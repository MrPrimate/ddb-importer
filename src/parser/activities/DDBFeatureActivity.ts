import { DICTIONARY } from "../../config/_module";
import { utils, logger } from "../../lib/_module";
import DDBBasicActivity from "./DDBBasicActivity";
import type DDBFeature from "../features/DDBFeature";
import { DDBDescriptions, DDBDataUtils } from "../lib/_module";

// these definitions arrive with action payload data merged on, so intersect
// with the action-backed shape for the fields the activity builders read
type TDefinitions = (IDDBClassFeatureDefinition | IDDBRacialTraitDefinition | IDDBFeatDefinition) & IDDBActionBackedDefinition;

interface IConsumptionPattern {
  regex: RegExp;
  // pool item identifier: dnd5e remaps bare identifiers via actor.identifiedItems,
  // and features covered by DICTIONARY.CONSUMPTION_LINKS are retargeted post-import
  // by autoLinkConsumption regardless
  target: string | ((match: RegExpExecArray) => string);
  type?: "hitDice";
  /** a pool several classes name alike: the target becomes that class's suffixed identifier */
  featureName?: string;
}

// checked in order, first match wins; group 1 must capture the spend amount.
// no g flag: these are module-level and a sticky lastIndex would leak between calls
export const CONSUMPTION_PATTERNS: IConsumptionPattern[] = [
  {
    regex: /(?:spend|expend) (\d+|\w+) (ki|focus) points?\b/i,
    // 2014 Ki is identified as 2024 Monk's Focus, as in the dnd5e 2014 SRD
    target: "monks-focus",
  },
  { regex: /(?:spend|expend) (\d+|\w+) sorcery points?\b/i, target: "sorcery-points" },
  { regex: /(?:spend|expend) (\d+|\w+) risk d(?:ie|ice)\b/i, target: "risk" },
  { regex: /(?:spend|expend) (\d+|\w+) blood points?\b/i, target: "blood-potency" },
  { regex: /spend (\d+|\w+) wick points?\b/i, target: "wick-points" },
  { regex: /(?:spend|expend) (\d+|\w+) grit points?\b/i, target: "grit-points" },
  { regex: /spend (\d+|\w+)(?: or more)? maneuver points?\b/i, target: "maneuver-points" },
  { regex: /(?:spend|expend) (\d+|\w+) moxie points?\b/i, target: "moxie" },
  { regex: /expend (\d+|\w+)(?: or more)? seals?\b/i, target: "baleful-interdict" },
  { regex: /expend (a|one) (?:use of (?:your )?)?bardic inspiration(?: die)?\b/i, target: "bardic-inspiration" },
  { regex: /expend (a|one) use of (?:your )?channel divinity\b/i, target: "channel-divinity", featureName: "Channel Divinity" },
  { regex: /expend (a|one) superiority d(?:ie|ice)\b/i, target: "superiority-dice" },
  {
    regex: /expend (a|one) use of (?:your )?(wild shape|second wind|favored enemy)\b/i,
    target: (match) => utils.referenceNameString(match[2]),
  },
  {
    regex: /(?:spend|expend) (a|one|\d+|\w+)(?: or more)?(?: of (?:your|its))? hit (?:point )?d(?:ie|ice)\b/i,
    target: "largest",
    type: "hitDice",
  },
];

export function parseConsumptionValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const digits = parseInt(raw);
  if (Number.isInteger(digits)) return digits;
  const lower = raw.toLowerCase();
  if (lower === "an") return 1;
  return DICTIONARY.numbers.find((num) => num.natural === lower)?.num ?? null;
}

interface IDDBFeatureActivity {
  name?: string | null;
  type: IDDBActivityType;
  ddbParent: DDBFeature;
  nameIdPrefix?: string | null;
  nameIdPostfix?: string | null;
  id?: string | null;
}

export default class DDBFeatureActivity extends DDBBasicActivity {
  declare ddbParent: DDBFeature;
  declare ddbDefinition: TDefinitions;

  /** builder-shape view of the activity data while parts are being assembled */
  get buildData(): IActivityData {
    return this.data as IActivityData;
  }

  override _init() {
    logger.debug(`Generating DDBFeatureActivity ${this.name ?? this.type ?? "?"} for ${this.ddbParent.name}`);
  }

  constructor({ type, name = null, ddbParent, nameIdPrefix = null, nameIdPostfix = null, id = null }: IDDBFeatureActivity) {
    super({
      type,
      name,
      ddbParent,
      foundryFeature: ddbParent.data,
      nameIdPrefix,
      nameIdPostfix,
      id,
    });

    // backgrounds don't build activities, so the background definition kind never reaches here
    this.ddbDefinition = this.ddbParent.ddbDefinition as typeof this.ddbDefinition;

  }

  _generateParsedActivation() {
    const actionType = this.ddbParent.getParsedActionType();
    if (!actionType) return;
    logger.debug(`Parsed manual activation type: ${actionType} for ${this.name}`);
    this.data.activation = {
      type: actionType,
      value: 1,
      condition: "",
    };
  }

  // note spells do not have activation
  override _generateActivation({ activationOverride = null }: { activationOverride?: I5eActivityActivation | null } = {}) {
    if (activationOverride) {
      this.data.activation = activationOverride;
      return;
    }
    // console.warn(`Generating Activation for ${this.name}`);
    if (!this.ddbDefinition.activation) {
      this._generateParsedActivation();
      return;
    }
    const actionType = DICTIONARY.actions.activationTypes
      .find((type) => type.id === this.ddbDefinition.activation.activationType);
    if (!actionType) {
      this._generateParsedActivation();
      return;
    }

    this.data.activation = {
      type: actionType.value,
      value: this.ddbDefinition.activation.activationTime || 1,
      condition: "",
    };
  }

  override _generateConsumption({ consumptionOverride = null }: { consumptionOverride?: I5eActivityConsumption | null } = {}) {
    if (consumptionOverride) {
      this.data.consumption = consumptionOverride;
      return;
    }
    const targets: I5eConsumptionTarget[] = [];
    const scaling = false;

    // types:
    // "attribute"
    // "hitDice"
    // "material"
    // "itemUses"

    if (this.ddbParent.rawCharacter) {
      // character features only consume labelled PC resources; monster raw characters never reach this parser
      const resources = (this.ddbParent.rawCharacter as I5ePCData).system.resources ?? {};
      Object.entries(resources).forEach(([resource, detail]) => {
        if (detail && this.ddbDefinition.name === detail.label) {
          targets.push({
            type: "attribute",
            target: `resources.${resource}.value`,
            value: 1,
            scaling: {
              mode: "",
              formula: "",
            },
          });
        }
      });
    }

    // actions often ship an empty-string description with the real text in the
    // snippet, so search both rather than nullish-falling-through
    const description = [this.ddbDefinition.description, this.ddbDefinition.snippet]
      .filter((text): text is string => !!text)
      .join("\n");
    let target = "";
    let match: RegExpExecArray | null = null;
    let matchedType: "itemUses" | "hitDice" = "itemUses";
    for (const pattern of CONSUMPTION_PATTERNS) {
      match = pattern.regex.exec(description);
      if (match) {
        target = pattern.featureName
          ? DDBDataUtils.featureIdentifier(pattern.featureName, this.ddbParent.klass)
          : typeof pattern.target === "string" ? pattern.target : pattern.target(match);
        if (pattern.type) matchedType = pattern.type;
        break;
      }
    }

    const consumptionType = this.ddbParent.usesOnActivity
      ? "activityUses"
      : "itemUses";

    const maxUses = foundry.utils.getProperty(this.ddbParent, "data.system.uses.max") as string;
    if (match) {
      targets.push({
        // hit dice spends always consume the actor's hit dice pool, never own uses
        type: matchedType === "hitDice" ? "hitDice" : consumptionType,
        target, // also adjusted later
        value: parseConsumptionValue(match[1]) ?? 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    } else if (this.ddbParent.resourceCharges !== null) {
      targets.push({
        type: consumptionType,
        target, // also adjusted later
        value: this.ddbParent.resourceCharges ?? 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    } else if (maxUses && maxUses !== "" && maxUses !== "0") {
      targets.push({
        type: consumptionType,
        target, // also adjusted later
        value: 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    } else if (targets.length === 0 && this.data._id) {
      // no uses to spend yet; an enricher override can still supply them after
      // the activities are built, so let the parent revisit this in _final()
      this.ddbParent._activitiesAwaitingUses.add(this.data._id);
    }

    this.data.consumption = {
      targets,
      scaling: {
        allowed: scaling,
        max: "",
      },
    };

  }

  override _generateDuration({ durationOverride = null }: { durationOverride?: I5eActivityDuration | null } = {}) {
    if (durationOverride) {
      this.data.duration = durationOverride;
      return;
    }
    const description = (this.ddbDefinition.description ?? this.ddbDefinition.snippet ?? "");
    const duration = DDBDescriptions.getDuration(description, false);

    if (duration.type === null) {
      // the parser intentionally emits null duration values, which the dnd5e schema accepts,
      // but I5eSystemDurationData.value only allows string | undefined
      this.data.duration = {
        value: "",
        units: "inst",
        special: "",
      };
      return;
    }

    this.data.duration = {
      value: duration.value ?? "",
      units: duration.units as TDurationUnit,
      special: duration.special,
    };
  }

  override _generateEffects() {
    logger.debug(`Stubbed effect generation for ${this.name}`);
    // Enchantments need effects here
  }

  override _generateRange({ rangeOverride = null }: { rangeOverride?: I5eActivityRange | null } = {}) {
    if (rangeOverride) {
      this.data.range = rangeOverride;
      return;
    }
    if (this.ddbDefinition.range && this.ddbDefinition.range.aoeType && this.ddbDefinition.range.aoeSize) {
      if (this.ddbDefinition.range.range) {
        this.data.range = {
          value: this.ddbDefinition.range.range,
          units: "ft",
          special: "",
        };
      } else {
        this.data.range = {
          value: null,
          units: "self",
          special: "",
        };
      }
    } else if (this.ddbDefinition.range && this.ddbDefinition.range.range) {
      this.data.range = {
        value: this.ddbDefinition.range.range,
        units: "ft",
        special: "",
      };
    } else {
      this.data.range = {
        value: ["utility", "summons", "enchant"].includes(this.type) ? null : 5,
        units: ["utility", "summons", "enchant"].includes(this.type) ? "self" : "ft",
        special: "",
      };
      const description = (this.ddbDefinition.description ?? this.ddbDefinition.snippet ?? "");
      const touchRegex = /touch a creature|creature you touch/ig;
      const touch = touchRegex.exec(description);
      if (touch) {
        this.data.range.units = "touch";
      }
    }

  }


  _getDescriptionTarget() {
    const description = (this.ddbDefinition.description ?? this.ddbDefinition.snippet ?? "");
    const target = {
      prompt: true,
      affects: {
        count: "",
        type: "",
        choice: false,
        special: "",
      },
      template: {
        count: "",
        contiguous: false,
        type: "",
        size: "",
        width: "",
        height: "",
        units: "ft",
      },
    };

    const targetsCreature = this.ddbParent.targetsCreature();
    const creatureTargetCount = (/(each|one|a|the) creature(?: or object)?/ig).exec(description);

    if (targetsCreature || creatureTargetCount) {
      target.affects.count = creatureTargetCount && ["one", "a", "the"].includes(creatureTargetCount[1]) ? "1" : "";
      target.affects.type = creatureTargetCount && creatureTargetCount[2] ? "creatureOrObject" : "creature";
    }
    const area = DDBDescriptions.textArea(description);
    if (area) {
      if (area.sizeWord === "of you") {
        const range = this.data.range ?? {};
        range.value = area.size;
        range.units = "ft";
        this.data.range = range;
        // some features such as Land's Aid name both a range around you and an area; an area in the
        // same paragraph, table cell or list item keeps its shape, while one elsewhere (another row
        // of a table) lends only its size, as a plain radius unless the word after the size names
        // the shape ("15-foot Cone")
        const stops = [...description.matchAll(/<\/?(?:p|td|th|li|tr|table|ul|ol)\b[^>]*>/gi)].map((stop) => stop.index);
        const start = Math.max(...stops.filter((index) => index < area.index), 0);
        const end = stops.find((index) => index > area.index) ?? description.length;
        const block = description.slice(start, end);
        const own = DDBDescriptions.textArea(block, { areaOnly: true });
        const placed = own ?? DDBDescriptions.textArea(description, { areaOnly: true });
        if (placed) {
          const sized = ["cone", "sphere", "cylinder", "line", "cube"].includes(placed.sizeWord) ? placed.sizeWord : "radius";
          target.template.type = own ? placed.type : sized;
          target.template.size = placed.size;
          target.template.height = own ? placed.height : "";
        }
      } else {
        target.template.type = area.type;
        target.template.size = area.size;
        target.template.height = area.height;
      }
    }

    const chooseRegex = /creature of your choice|choose (?<num>\w+) creatures within/ig;
    const chooseMatch = chooseRegex.exec(description);
    if (chooseMatch) {
      if ((this.buildData.damage?.parts?.length ?? 0) > 0 || ["save", "attack", "damage"].includes(this.type)) {
        target.affects.type = "enemy";
      } else if (["heal"].includes(this.type)) {
        target.affects.type = "ally";
      }
      target.affects.choice = true;
      const chooseNum = chooseMatch.groups?.num;
      if (chooseNum) {
        const number = parseConsumptionValue(chooseNum);
        target.affects.count = number ? String(number) : "";
        if (!number) {
          target.affects.special = chooseNum;
        }
      }
    }

    return target;
  }

  override _generateTarget({ targetOverride = null, targetSelf = null, noTemplate = null }: {
    targetOverride?: I5eActivityTarget | null;
    targetSelf?: IDDBFeatureActivityBuild["targetSelf"];
    noTemplate?: IDDBFeatureActivityBuild["noTemplate"];
  } = {}) {
    if (targetOverride) {
      this.data.target = targetOverride;
      return;
    }

    let data = {
      template: {
        count: "",
        contiguous: false,
        type: "",
        size: "",
        width: "",
        height: "",
        units: "ft",
      },
      affects: {
        count: "",
        type: "",
        choice: false,
        special: "",
      },
      prompt: true,
    };

    const ddbRange = this.ddbDefinition.range;
    if (ddbRange && ddbRange.aoeType && ddbRange.aoeSize) {
      const type = DICTIONARY.actions.aoeType.find((type) => type.id === ddbRange.aoeType)?.value ?? "";
      const size = type === "line" ? ddbRange.range : ddbRange.aoeSize;
      data = foundry.utils.mergeObject(data, {
        template: {
          type,
          size: size ? `${size}` : "",
          width: type === "line" ? `${ddbRange.aoeSize}` : "",
        },
      });
      data.affects.type = "creature";
    } else {
      data = this._getDescriptionTarget();
    }

    if (targetSelf) {
      data.affects.type = "self";
    }

    if (data.affects.type === "" && ["save", "attack", "damage"].includes(this.type)) {
      data.affects.type = "creature";
    }

    if (noTemplate) {
      data.template = {
        count: "",
        contiguous: false,
        type: "",
        size: "",
        width: "",
        height: "",
        units: "ft",
      };
    }

    this.data.target = data as unknown as I5eActivityTarget;

  }

  override _generateDamage({ parts = null, includeBase = false, allowCritical = null, onSave = null }: {
    parts?: I5eDamagePart[] | null;
    includeBase?: boolean;
    allowCritical?: boolean | null;
    onSave?: string | null;
  } = {}) {
    if (!this.ddbParent.getDamage && !parts) {
      return;
    }
    // an enricher's flat part ("+10", "@prof") has no die but is still damage; the parsed fallback
    // keeps the stricter rule so a bonus-only parse does not become an activity
    const damage = (parts ?? [this.ddbParent.getDamage()])
      .filter((part) => {
        if (!part) return false;
        return part.denomination || part.custom?.enabled || (parts !== null && `${part.bonus ?? ""}`.trim() !== "");
      });

    if (!damage || damage.length === 0) return;

    this.buildData.damage = {
      critical: {
        allow: allowCritical ?? (this.type === "attack" || this.foundryFeature.type === "weapon"),
      },
      includeBase,
      parts: damage,
    };
    // an enricher's build onSave ("none" for "or it takes" text); without it dnd5e defaults to half
    if (onSave) foundry.utils.setProperty(this.buildData.damage, "onSave", onSave);

    // damage: {
    //   critical: {
    //     allow: false,
    //     bonus: source.system.critical?.damage
    //   },
    //   onSave: (source.type === "spell") && (source.system.level === 0) ? "none" : "half",
    //   includeBase: true,
    //   parts: damageParts.map(part => this.transformDamagePartData(source, part)) ?? []
    // }
  }

  override _generateHealing({ part = null }: { part?: any; healingPart?: any; healingChatFlavor?: string | null } = {}) {
    if (part) {
      this.buildData.healing = part;
      return;
    }

    if (!this.ddbParent.getDamage) return;
    const damage = this.ddbParent.getDamage();

    if (!damage) return;

    damage.types ??= [];
    if (damage.types.length === 0) damage.types.push(this._grantsOnlyTemporaryHitPoints() ? "temphp" : "healing");
    this.buildData.healing = damage;
  }

  /**
   * DDB ships feature heals with no type. Text granting Temporary Hit Points with no sentence about
   * regaining Hit Points makes it a temphp part, so it does not heal real Hit Points.
   */
  _grantsOnlyTemporaryHitPoints(): boolean {
    const text = [this.ddbDefinition.description, this.ddbDefinition.snippet]
      .filter((text): text is string => !!text)
      .join(" ")
      .replace(/<[^>]*>/g, " ");
    return (/\btemporary hit points\b/i).test(text)
      && !(/\bregains?\b[^.]*\bhit points\b/i).test(text.replace(/\btemporary hit points\b/gi, ""));
  }

  override _generateSave({ saveOverride = null }: { saveOverride?: I5eActivitySave | null } = {}) {
    if (saveOverride) {
      this.buildData.save = saveOverride;
      return;
    }
    const fixedDC = this.ddbDefinition.fixedSaveDc ? this.ddbDefinition.fixedSaveDc : null;
    const calculation = fixedDC
      ? ""
      : (this.ddbDefinition.abilityModifierStatId)
        ? DICTIONARY.actor.abilities.find((stat) => stat.id === this.ddbDefinition.abilityModifierStatId)?.value ?? "spellcasting"
        : "spellcasting";

    const saveAbility = (this.ddbDefinition.saveStatId)
      ? DICTIONARY.actor.abilities.find((stat) => stat.id === this.ddbDefinition.saveStatId)?.value ?? null
      : null;

    if (!saveAbility) {
      if (this.ddbParent._descriptionSave) {
        this.buildData.save = this.ddbParent._descriptionSave;
        return;
      }
    }

    this.buildData.save = {
      ability: saveAbility ? [saveAbility] : [Object.keys(CONFIG.DND5E.abilities)[0]],
      dc: {
        calculation,
        formula: String(fixedDC ?? ""),
      },
    };
  }

  override _generateAttack({ attackOverride = null, unarmed = false, spell = false }: {
    attackOverride?: I5eActivityAttack | null;
    unarmed?: boolean;
    spell?: boolean;
  } = {}) {
    if (attackOverride) {
      this.buildData.attack = attackOverride;
      return;
    }
    let type = "melee";
    let classification = unarmed
      ? "unarmed"
      : spell
        ? "spell"
        : "weapon"; // unarmed, weapon, spell

    if (!unarmed && !spell) {
      if (this.ddbDefinition.attackSubtype === 3) {
        classification = "unarmed";
      } else if (this.ddbDefinition.attackSubtype === 2) {
        classification = "natural";
      }
    }

    if (this.ddbDefinition.actionType === 2) {
      classification = "spell";
    }

    if (this.ddbDefinition.actionType === 1) {
      if (this.ddbDefinition.attackTypeRange === 2) {
        type = "ranged";
      } else {
        type = "melee";
      }
    } else if (this.ddbDefinition.rangeId && this.ddbDefinition.rangeId === 1) {
      type = "melee";
    } else if (this.ddbDefinition.rangeId && this.ddbDefinition.rangeId === 2) {
      type = "ranged";
    } else if (this.ddbDefinition.range?.range) {
      type = "ranged";
    }

    const attack: I5eActivityAttack = {
      ability: this.ddbParent.getActionAttackAbility(),
      // feature-granted attack bonuses (bonus/unarmed-attacks) are rule changes owned by the
      // granting feature's effect, never baked into another document's activity
      bonus: "",
      critical: {
        threshold: undefined,
      },
      flat: false, // almost never false for PC features
      type: {
        value: type,
        classification,
      },
    };

    if (this.ddbDefinition.isMartialArts) {
      const systemData = this.ddbParent.data.system as { properties?: string[] };
      systemData.properties = utils.addToProperties(systemData.properties ?? [], "fin");
    }

    this.buildData.attack = attack;
    if (this.buildData.damage) foundry.utils.setProperty(this.buildData.damage, "includeBase", true);

  }

  override _generateRoll({ name = null, rollOverride = null, damageParts = null, includeBase = false }: {
    name?: string | null;
    rollOverride?: I5eActivityRoll | null;
    damageParts?: I5eDamagePart[] | null;
    includeBase?: boolean;
  } = {}) {
    if (rollOverride) {
      this.buildData.roll = rollOverride;
      return;
    }
    this._generateDamage({ parts: damageParts, includeBase });

    const generatedDamageParts = this.buildData.damage?.parts ?? [];
    if (generatedDamageParts.length > 0) {
      // {
      //   number: null,
      //   denomination: null,
      //   bonus: "",
      //   types: damageType ? [damageType] : [],
      //   custom: {
      //     enabled: false,
      //     formula: "",
      //   },
      //   scaling: {
      //     mode: "whole",
      //     number: null,
      //     formula: "",
      //   },
      // };
      const formulaParts = [];
      for (const part of generatedDamageParts) {
        if (part.custom?.enabled && part.custom.formula) {
          formulaParts.push(`(${part.custom.formula})`);
        } else if (part.number && part.denomination) {
          let formulaPart = `${part.number}d${part.denomination}`;
          if (part.bonus && part.bonus !== "") {
            formulaPart += ` + ${part.bonus}`;
          }
          formulaParts.push(`(${formulaPart})`);
        }
      }
      if (formulaParts.length === 0) return;
      this.buildData.roll = {
        name: name ?? "Roll",
        formula: formulaParts.join(" + "),
      };
    }
    delete this.buildData.damage;

  }

  override build({
    activationOverride = null,
    additionalTargets = null,
    allowCritical = null,
    attackData = {},
    attackOverride = null,
    spellOverride = null,
    chatFlavor = null,
    checkOverride = null,
    consumeActivity = null,
    consumeItem = null,
    consumptionOverride = null,
    criticalDamage = null,
    damageParts = null,
    damageScalingOverride = null,
    data = null,
    ddbMacroOverride = null,
    durationOverride = null,
    generateActivation = true,
    generateAttack = false,
    generateSpell = false,
    generateCheck = false,
    generateConsumption = true,
    generateDamage = false,
    generateDDBMacro = false,
    generateDescription = false,
    generateDuration = true,
    generateEffects = true,
    generateEnchant = false,
    generateHealing = false,
    generateRange = true,
    generateRoll = false,
    generateSave = false,
    generateSummon = false,
    generateTarget = true,
    generateUses = false,
    healingPart = null,
    img = null,
    includeBase = false,
    includeBaseDamage = false,
    noeffect = false,
    noTemplate = null,
    onSave = null,
    rangeOverride = null,
    saveOverride = null,
    targetOverride = null,
    targetSelf = null,
    usesOverride = null,
    rollOverride = null,
    rollOverrideName = null,
  }: IDDBFeatureActivityBuild = {}) {

    if (generateActivation) this._generateActivation({ activationOverride });
    if (generateAttack) this._generateAttack({ attackOverride });
    if (generateConsumption) this._generateConsumption({ consumptionOverride });
    if (generateDuration) this._generateDuration({ durationOverride });
    if (generateSave) this._generateSave({ saveOverride });
    if (generateDamage) this._generateDamage({ includeBase, parts: damageParts, allowCritical, onSave });
    if (generateHealing) this._generateHealing({ part: healingPart });
    if (generateRange) this._generateRange({ rangeOverride });
    if (generateTarget) this._generateTarget({ targetOverride, targetSelf, noTemplate });
    if (generateRoll) this._generateRoll({ rollOverride, damageParts, includeBase, name: rollOverrideName });

    super.build({
      generateActivation: false,
      generateAttack: false,
      generateConsumption: false,
      generateSpell,
      generateCheck,
      generateDamage: false,
      generateDescription,
      generateDuration: false,
      generateEffects,
      generateHealing: false,
      generateRange: false,
      generateSave: false,
      generateTarget: false,
      generateDDBMacro,
      generateEnchant,
      generateRoll: false,
      generateSummon,
      generateUses,
      chatFlavor,
      onSave,
      noeffect,
      rollOverride,
      targetOverride,
      checkOverride,
      spellOverride,
      rangeOverride,
      activationOverride,
      noManualActivation: true,
      durationOverride,
      img,
      ddbMacroOverride,
      usesOverride,
      additionalTargets,
      consumeActivity,
      consumeItem,
      saveOverride,
      data,
      attackData,
      includeBaseDamage,
      criticalDamage,
      damageScalingOverride,
      healingPart: (healingPart as { part?: I5eDamagePart } | null)?.part ?? healingPart ?? null,
      healingChatFlavor: (healingPart as { chatFlavor?: string | null } | null)?.chatFlavor ?? null,
      damageParts,
    });

  }

}
