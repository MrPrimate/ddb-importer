import { utils, logger, CompendiumHelper } from "../../../lib/_module";
import { DICTIONARY } from "../../../config/_module";
import { DDBMonsterFeatureActivity } from "../../activities/_module";
import { DDBMonsterFeatureEnricher, Effects } from "../../enrichers/_module";
import { DDBTable, DDBReferenceLinker, DDBDescriptions, SystemHelpers } from "../../lib/_module";
import { DDBMonsterDamage } from "./DDBMonsterDamage";
import { monsterDamageAppliedStatuses, monsterDamageModeName } from "./MonsterDamageModes";
import DDBMonster from "../../DDBMonster";
import { IMonsterWeaponDictionary } from "../../../config/dictionary/actor/monsters";
import DDBActivityFactoryMixin from "../../activities/mixins/DDBActivityFactoryMixin";
import { LAIR_LABEL_WORDS, stripBlock } from "../../enrichers/monster/Generic/_ZoneText";
import { monsterLinksToResidue, parseSummon } from "../../enrichers/monster/Generic/_SummonText";
import { applyNativeExpiry } from "../../enrichers/effects/EffectExpiryHelpers";


interface IDDBMonsterFeature {
  ddbMonster?: DDBMonster;
  html?: string;
  type?: TDDBMonsterActionType;
  titleHTML?: string;
  fullName?: string;
  actionCopy?: boolean;
  updateExisting?: boolean;
  hideDescription?: boolean;
  sort?: number | null;
  // policy overrides; when undefined the matching game setting supplies the value
  stripName?: boolean;
  stripFlagData?: boolean;
}

type TDDBMonsterFeatureDocumentType = "feat" | "weapon";

export default class DDBMonsterFeature extends DDBActivityFactoryMixin<TDDBMonsterFeatureDocumentType> {

  declare rawCharacter: I5eMonsterData | null;
  declare data: I5eWeaponItem | I5eFeatItem;

  // every use is behind a this.templateType === "weapon" guard, which cannot
  // narrow the union on this.data, so expose the weapon view directly
  get weaponData(): I5eWeaponItem {
    return this.data as I5eWeaponItem;
  }

  declare enricher: DDBMonsterFeatureEnricher;
  declare type: TDDBMonsterActionType;
  actionData: IDDBMonsterActionData;
  // fields marked with ! are assigned in prepare(), which the constructor always calls
  descriptionParse!: IFeatureBasicsResult;
  descriptionSave!: IFeatureBasicsSave;
  // memoised by the multiSaveSections getter; [] means "one save, do not reshape"
  #multiSaveSectionCache?: { slice: ISectionSlice; save: IParsedSave }[];
  name: string;
  isAction = null;
  legacy: boolean;
  is2014: boolean;
  is2024: boolean;
  originalName!: string;
  ddbMonster: DDBMonster;
  html: string;
  strippedHtml!: string;
  levelBonus!: boolean;
  profBonus!: boolean;
  sort: number | null;
  isAttack!: boolean;
  isSummonAttack!: boolean;
  isSave!: boolean;
  isRecharge!: RegExpMatchArray | null;
  fullName: string;
  stripName: boolean;
  hideDescription: boolean;
  updateExisting: boolean;
  stripFlagData: boolean;
  titleHTML?: string;
  actionCopy: boolean;
  isSpellSave!: boolean;
  isSavingThrow!: boolean;
  isSummonSave!: boolean;
  halfDamage!: boolean;
  pbToAttack!: boolean;
  weaponAttack!: boolean;
  spellAttack!: boolean;
  meleeAttack!: boolean;
  rangedAttack!: boolean;
  healingAction!: boolean;
  toHit!: number;
  yourSpellAttackModToHit!: boolean;
  templateType!: "feat" | "weapon";
  weaponLookup: IMonsterWeaponDictionary | undefined;
  identifier!: string;
  isCompanion!: boolean;
  nameSplit?: string;
  use2024Spells: boolean;
  useCastActivity: boolean;
  // assigned at the start of generateDamageInfo() before any read
  ddbMonsterDamage!: DDBMonsterDamage;
  #damageModeQueued = false;
  // assigned by #generateSpellcastingData() before spell activity generation reads it
  spellCastingData!: IMonsterSpellcastingData;

  /**
   * "Recharges after a Short or Long Rest", the singular 2024 "Recharge after", a short-rest-only
   * form, and the third-party "recharges on a short or long rest". Also "Recharge after Short or Long
   * Rest", "Recharges after Finishing a Short or Long Rest" and "Recharges after a Long or Short Rest".
   */
  static RECHARGES_AFTER_REST = /Recharges? (?:after|on) (?:finishing )?(?:a )?(Short or Long|Long or Short|Long|Short) Rest/i;

  // any other "Recharges after ..." ("the Conjurer Casts a Conjuration Spell of 1st Level or Higher",
  // "9 Days"): one use the GM restores, with no rest or roll to recover it
  static RECHARGES_AFTER_OTHER = /Recharges? after (?!(?:finishing )?(?:a )?(?:Short|Long) (?:or (?:Short|Long) )?Rest)/i;

  #generateAdjustedName() {
    this.originalName = `${this.name}`;
    if (!this.stripName) return;
    const regex = /(.*)\s*\((:?costs? \d actions|Recharges? (?:after|on) a (Short or Long|Long|Short) Rest|(?!Spell;|Psionics;).*\d\/day|recharge \d ?- ?\d|Recharge \d)\)/i;
    const nameMatch = this.name.replace(/[–\u2014−]/g, "-").match(regex);
    if (nameMatch) {
      this.data.name = nameMatch[1].trim();
      this.nameSplit = nameMatch[2];
    } else {
      const regex2 = /(.*)\s*\((.*); (:?costs \d actions|Recharges? (?:after|on) a (Short or Long|Long|Short) Rest|(?!Spell;|Psionics;).*\d\/day|recharge \d-\d|Recharge \d)\)/i;
      const nameMatch2 = this.name.replace(/[–\u2014−]/g, "-").match(regex2);
      if (nameMatch2) {
        this.data.name = `${nameMatch2[1].trim()} (${nameMatch2[2].trim()})`;
        this.nameSplit = nameMatch2[3];
      }
    }
  }

  createBaseFeature() {
    this.data = {
      _id: foundry.utils.randomID(),
      name: this.name,
      type: this.templateType,
      system: SystemHelpers.getTemplate(this.templateType),
      effects: [],
      flags: {
        ddbimporter: {
          levelBonus: false,
          profBonus: false,
          spellSave: false,
          dndbeyond: {
          },
        },
        monsterMunch: {
          titleHTML: this.titleHTML ?? "",
          fullName: this.fullName,
          actionCopy: this.actionCopy,
          type: this.type,
          description: this.html,
        },
      },
    };
    // these templates not good
    if ("requirements" in this.data.system) {
      this.data.system.requirements = "";
    }
    this.data.sort = this.sort ?? undefined;
    this.levelBonus = false;
    this.profBonus = false;
  }

  #derivedWeapon = false;
  #bonusWeapon = false;

  /**
   * Whether alternate damage becomes extra attack activities ("Versatile", damage modes) in the
   * feature slots. Weapons from the dictionary keep their own ids for these, but the attacks made
   * weapons from their text (#derivedWeaponLookup) were features until then and keep those ids.
   */
  get #keepsDamageModeActivities(): boolean {
    return this.templateType !== "weapon" || this.#derivedWeapon;
  }

  /**
   * Whether the text before a "within N feet" ends with a seen or other target the distance is the
   * range of ("an ally the bonesplitter can see", "one Humanoid that the fiend can see"). "All
   * hostile creatures the sentinel can see within 30 feet of it" takes every one of them, so that
   * distance stays the area; "each beam targeting a creature the seer can see" picks one creature
   * per beam, so it does not. The "it can see" forms are left to the area search's lookbehind, which
   * skips them and keeps looking for a real area.
   */
  static isRangeTargetBefore(before: string): boolean {
    return DDBMonsterFeature.rangeTargetBefore(before) !== null;
  }

  /**
   * Whether a distance after a range target is the feature's area: a named shape ("Each creature
   * in a 10-foot sphere centered on that point") or a distance around everyone in its sentence
   * ("All other creatures within 15 feet of the treant"), but not light the target sheds ("in a
   * 10-foot radius") or a loose distance ("a willing ally within 5 feet of the original target").
   */
  static #isAreaAfterRangeTarget(text: string, match: RegExpExecArray, namedShapes: string[]): boolean {
    const before = text.slice(0, match.index);
    if ((/\blight $/i).test(before)) return false;
    if (namedShapes.includes(match[2].toLowerCase())) return true;
    const sentence = before.slice(before.lastIndexOf(". ") + 1);
    return (/\b(?:all|each|every)\s+(?:(?!(?:a|an|one)\b)[\w'’-]+\s+){0,4}$/i).test(sentence);
  }

  /**
   * The seen or other target a "within N feet" distance is the range of (see `isRangeTargetBefore`):
   * whether it is a creature ("an ally", "one Humanoid", but not "a point on the ground"), how many
   * ("up to three creatures" is 3, a singular noun 1, a bare plural open), and whether it names
   * the creature of a trigger ("When an ally the wight can see within 5 feet of them is hit"),
   * which is not who the feature affects.
   */
  static rangeTargetBefore(before: string): { creature: boolean; count: string; trigger: boolean; noun: string } | null {
    const target = (/(?:\b([\w'’-]+) (?:that )?the (?:[\w'’-]+ ){1,3}can see|\banother (creature)) $/i).exec(before);
    if (!target) return null;
    const lead = before.slice(0, target.index);
    if ((/\b(?:all|any|each|every)\s+(?:(?!(?:a|an|one)\b)[\w'’-]+\s+){0,5}$/i).test(lead)) return null;
    const noun = (target[1] ?? target[2]).toLowerCase();
    const sentence = lead.slice(Math.max(lead.lastIndexOf(". "), lead.lastIndexOf(": ")) + 1);
    const creatureTypes = Object.keys(CONFIG.DND5E?.creatureTypes ?? {});
    const singular = ["creature", "target", "ally", "enemy", "humanoid", ...creatureTypes];
    const plural = ["creatures", "targets", "allies", "enemies", "humanoids", ...creatureTypes.map((type) => `${type}s`)];
    const words = DICTIONARY.numbers.filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a");
    const counted = new RegExp(`\\b(${words.map((entry) => entry.natural).join("|")})\\s+(?:[\\w'’-]+\\s+){0,3}$`, "i").exec(lead);
    const countWord = counted?.[1].toLowerCase();
    // a plural opening its sentence with no count is everyone ("Creatures the sentinel can see
    // within 30 feet of it have disadvantage")
    if (plural.includes(noun) && !countWord && (/^\s*(?:[\w'’-]+\s+){0,2}$/).test(sentence)) return null;
    // one target per bolt ("three bolts, each of which can strike a target") is no count of one
    const perEach = (/\beach\b[^.]{0,40}\b(?:a|an)\s+$/i).test(lead);
    const count = countWord
      ? `${words.find((entry) => entry.natural === countWord)?.num ?? ""}`
      : singular.includes(noun) && !perEach ? "1" : "";
    const trigger = (/^\s*(?:when|whenever|if|after|in response to)\b[^,]*$/i).test(sentence);
    return { creature: singular.includes(noun) || plural.includes(noun), count, trigger, noun };
  }

  /**
   * Whether the creature a trigger names is also who the feature acts on, read from the text after
   * the trigger: "the captain magically turns that ally invisible", "give that creature advantage",
   * "the target can add a d4", "reduces that damage by 10". A feature aimed at the attacker ("The
   * attacker must succeed on a DC 13 Constitution saving throw", "forces the attacker to reroll")
   * acts on someone else.
   */
  static triggerCreatureBenefits(after: string, noun: string): boolean {
    if ((/\b(?:the|an?) attacker\b|\battacker['’]s\b/i).test(after)) return false;
    const nouns = [...new Set([noun, noun.replace(/ies$/, "y").replace(/s$/, ""), "creature", "target", "ally"])]
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return new RegExp(`\\b(?:that|the) (?:${nouns.join("|")})\\b|\\bthat damage\\b`, "i").test(after);
  }

  /**
   * Targets a text chooses ("targets one humanoid", "touches one willing creature", "touches another
   * creature", "chooses one humanoid", "targets up to three creatures", "while targeting up to five
   * creatures", the 2024 "DC 13, one Humanoid"): the most it can pick, and whether they are
   * creatures. "One or more" is a choice with no maximum, so its count stays open. "Targeting" counts
   * only before "up to": "targeting one to three creatures" (Gauth) is a range of counts, and
   * "each ray targeting one creature" is one per ray.
   */
  static chosenTargets(text: string): { count: string; creature: boolean } | null {
    const words = DICTIONARY.numbers.filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a");
    const word = words.map((entry) => entry.natural).join("|");
    // the noun can follow a size or a condition: "one Large or smaller creature", "one incapacitated
    // creature"
    const creatureTypes = Object.keys(CONFIG.DND5E?.creatureTypes ?? {});
    const nouns = ["creature", "target", "humanoid", "ally", "enemy", ...creatureTypes];
    const candidates = [...text.matchAll(new RegExp(`\\b(targets|can target|touches|chooses|targeting(?= up to )|DC \\d+,) (?:up to )?(${word}|another)(?: or (${word}|more))?\\b((?: [\\w-]+){1,5})`, "gi"))]
      .map((match) => {
        const most = (match[3] ?? match[2]).toLowerCase();
        const count = most === "another" ? 1 : words.find((entry) => entry.natural === most)?.num;
        const creature = match[4].trim().split(/\s+/).some((noun) => nouns.includes(noun.toLowerCase().replace(/ies$/, "y").replace(/s$/, "")));
        return { another: match[2].toLowerCase() === "another", count: count ? `${count}` : "", creature,
          // "chooses one of the following" is not a target
          menu: match[1].toLowerCase() === "chooses" && !creature };
      });
    // the first choice decides unless it is "another" in a trigger ("When an enemy
    // targets another creature, the guardian chooses two creatures"), which yields to a later
    // counted choice of creatures; a menu ("chooses one of the following") is never one, so it
    // leaves the "another" standing
    const first = candidates[0];
    if (!first) return null;
    const chosen = first.another
      ? candidates.find((candidate) => !candidate.another && candidate.creature) ?? first
      : first;
    if (chosen.menu) return null;
    return { count: chosen.count, creature: chosen.creature };
  }

  /**
   * The targets an attack roll names before its hit ("reach 10 ft., up to two targets. Hit:"): how
   * many, one when it names none, and whether a "target" may be an object as well as a creature.
   */
  static attackRollTargets(text: string): { count: string; type: "creature" | "creatureOrObject" } {
    const roll = text.split(/\bHit:/i)[0];
    const words = DICTIONARY.numbers.filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a");
    const match = roll.match(new RegExp(`\\b(?:up to )?(${words.map((entry) => entry.natural).join("|")}) (targets?|creatures?)\\b`, "i"));
    return {
      count: `${words.find((entry) => entry.natural === match?.[1]?.toLowerCase())?.num ?? 1}`,
      type: match && (/^targets?$/i).test(match[2]) ? "creatureOrObject" : "creature",
    };
  }

  /**
   * A parsed part as a weapon roll part, without the ability modifier, which dnd5e adds to a
   * weapon's base roll itself. The parsed parts keep it, as they also serve activities that do not
   * include the base (a save, an ongoing grapple's damage) and would otherwise roll without it.
   */
  static weaponDamagePart(damagePart: IDDBMonsterActionDataDamagePart): I5eDamagePart {
    return SystemHelpers.buildDamagePart({
      damageString: damagePart.damageString,
      types: damagePart.damageTypes,
      stripMod: true,
    });
  }

  /**
   * A dictionary weapon carrying a magic bonus before its name ("+1 Rapier"). The bonus after the
   * name ("Longsword +1") already matches the dictionary by prefix.
   */
  static bonusWeaponMatch(name: string): IMonsterWeaponDictionary | undefined {
    const baseName = name.replace(/\s*\(.*$/, "").trim();
    const bonus = baseName.match(/^\+\d+\s+(.+)$/);
    if (!bonus) return undefined;
    const weapon = DICTIONARY.monsters.weapons.find((w) => w.weaponType !== "natural" && bonus[1].startsWith(w.name));
    return weapon ? { ...weapon, properties: { ...weapon.properties, mgc: true } } : undefined;
  }

  /**
   * Weapon lookup for an attack the weapon dictionary does not name by prefix. Following the
   * official Monster Manual, every such attack is a natural weapon (claws and gores, but also
   * rocks, rays, bursts and touches, which keep their spell classification on the activity),
   * except a dictionary weapon with a leading magic bonus. Recharge attacks stay features.
   */
  #derivedWeaponLookup(): IMonsterWeaponDictionary | undefined {
    if (!this.isAttack || this.isRecharge !== null) return undefined;
    this.#derivedWeapon = true;
    const bonusWeapon = DDBMonsterFeature.bonusWeaponMatch(this.name);
    if (bonusWeapon) {
      this.#bonusWeapon = true;
      return bonusWeapon;
    }
    return {
      name: this.name.replace(/\s*\(.*$/, "").trim(),
      actionType: this.rangedAttack && !this.meleeAttack ? "rwak" : "mwak",
      weaponType: "natural",
      properties: {},
    };
  }

  // prepare the html in this.html for a parse, runs some checks and pregen to calculate values
  prepare() {
    this.strippedHtml = utils.stripHtml(`${this.html}`).trim();

    const descriptionParse: IFeatureBasicsResult = DDBDescriptions.featureBasics({ text: this.strippedHtml });
    this.descriptionParse = descriptionParse;

    // set calc flags
    this.isAttack = descriptionParse.properties.isAttack;
    this.isSummonAttack = descriptionParse.properties.isSummonAttack;
    this.isSpellSave = descriptionParse.properties.isSpellSave;
    this.isSavingThrow = descriptionParse.properties.isSavingThrow;
    this.isSummonSave = descriptionParse.properties.isSummonSave;
    this.isSave = descriptionParse.properties.isSave;
    this.halfDamage = descriptionParse.properties.halfDamage;
    this.pbToAttack = descriptionParse.properties.pbToAttack;
    this.weaponAttack = descriptionParse.properties.weaponAttack;
    // warning - unclear how to parse these out for 2024 monsters
    // https://comicbook.com/gaming/news/dungeons-dragons-first-look-2025-monster-manual/
    this.spellAttack = descriptionParse.properties.spellAttack;
    this.meleeAttack = descriptionParse.properties.meleeAttack;
    this.rangedAttack = descriptionParse.properties.rangedAttack;
    this.healingAction = descriptionParse.properties.healingAction;
    this.toHit = descriptionParse.properties.toHit;
    this.yourSpellAttackModToHit = descriptionParse.properties.yourSpellAttackModToHit;
    this.descriptionSave = descriptionParse.save;

    this.isRecharge = this.#matchRecharge();
    this.templateType = this.isAttack && this.isRecharge === null ? "weapon" : "feat";
    this.weaponLookup = DICTIONARY.monsters.weapons.find((weapon) => this.name.startsWith(weapon.name))
      ?? this.#derivedWeaponLookup();

    if (this.name === "Legendary Actions" || !this.weaponLookup) {
      this.templateType = "feat";
    } else if (this.weaponLookup) {
      this.templateType = "weapon";
    }

    if (!this.data) this.createBaseFeature();
    this.#generateAdjustedName();

    foundry.utils.setProperty(this.data, "flags.midiProperties", descriptionParse.midiProperties);

    this.identifier = utils.referenceNameString(this.data.name.toLowerCase());
    this.data.system.identifier = this.identifier;

    // if not attack set to a monster type action
    if (this.templateType !== "weapon") foundry.utils.setProperty(this.data, "system.type.value", "monster");

    this.isCompanion = foundry.utils.getProperty(this.ddbMonster, "npc.flags.ddbimporter.entityTypeId") === "companion-feature";

    if (this.isSummonSave) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.spellSave", true);
    }
    if (this.isSummonAttack) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.spellAttack", true);
    }


  }

  override async loadEnricher() {
    await this.enricher.init();
    await this.enricher.load({
      ddbParser: this,
      monster: this.ddbMonster.npc,
      name: this.name,
    });
  }

  resetActionData() {
    this.actionData = {
      baseWeapon: null,
      baseTool: null,
      damage: {
        base: undefined,
        onSave: null,
        // parts: [],
        // versatile: "",
      },
      damageParts: [],
      healingParts: [],
      versatileParts: [],
      saveParts: [],
      formula: "",
      target: {
        template: {
          count: "",
          contiguous: false,
          type: "", // line
          size: "", // 60
          width: "",
          height: "",
          units: "ft", // ft
        },
        affects: {
          count: "",
          type: "",
          choice: false,
          special: "",
        },
        prompt: true,
        override: false,
      },
      duration: {
        "value": "",
        "units": "inst",
      },
      extraAttackBonus: 0,
      baseAbility: null,
      proficient: false,
      properties: {
        "amm": false,
        "fin": false,
        "fir": false,
        "foc": false,
        "hvy": false,
        "lgt": false,
        "lod": false,
        "rch": false,
        "rel": false,
        "ret": false,
        "spc": false,
        "thr": false,
        "two": false,
        "ver": false,
        "mgc": false,
      },
      range: {
        value: null,
        long: null,
        units: "",
        reach: null,
      },
      activation: {
        type: undefined,
        value: null,
        condition: "",
      },
      save: {
        ability: [],
        dc: {
          calculation: "",
          formula: "",
        },
      },
      uses: {
        spent: null,
        max: null,
        recovery: [
          // { period: "", type: 'recoverAll', formula: undefined },
        ],
      },
      consumptionValue: null,
      consumptionTargets: [],
    };
  }

  constructor(name: string, { ddbMonster, html, type, titleHTML, fullName, actionCopy, updateExisting, hideDescription, sort, stripName, stripFlagData }: IDDBMonsterFeature) {

    // a missing monster previously blew up further down with a TypeError; fail loudly instead
    if (!ddbMonster) {
      throw new Error(`DDBMonsterFeature "${name}" constructed without a ddbMonster`);
    }

    const enricher = new DDBMonsterFeatureEnricher({ activityGenerator: DDBMonsterFeatureActivity });
    super({
      enricher,
      activityGenerator: DDBMonsterFeatureActivity,
      useMidiAutomations: ddbMonster.addMonsterEffects,
    });

    this.name = utils.nameString(name);
    this.ddbMonster = ddbMonster;
    this.rawCharacter = ddbMonster.npc;
    this.is2014 = ddbMonster.is2014;
    this.is2024 = !this.is2014;
    this.legacy = ddbMonster.legacy;
    this.useCastActivity = ddbMonster.useCastActivity ?? false;
    this.use2024Spells = ddbMonster.use2024Spells ?? false;

    this.type = type ?? "action";
    this.html = html ?? "";
    this.titleHTML = titleHTML ?? undefined;
    this.fullName = fullName ?? this.name;
    this.actionCopy = actionCopy ?? false;
    this.sort = sort ?? null;

    this.hideDescription = hideDescription ?? utils.getSetting<boolean>("munching-policy-hide-description");
    this.updateExisting = updateExisting ?? utils.getSetting<boolean>("munching-policy-update-existing");
    this.stripName = stripName ?? utils.getSetting<boolean>("munching-policy-monster-strip-name");
    this.stripFlagData = stripFlagData ?? utils.getSetting<boolean>("munching-policy-monster-strip-flag-data");

    this.prepare();

    // copy source details from parent
    const oldSource = foundry.utils.getProperty(this, "ddbMonster.npc.system.details.source");
    if (oldSource) {
      foundry.utils.setProperty(this, "data.system.source", oldSource);
    }

    const source = foundry.utils.getProperty(this, "data.system.source");
    if (source) foundry.utils.setProperty(this.data, "system.source", source);

    this.actionData = {} as any;
    this.resetActionData();

  }

  damageModReplace(text: string) {
    let result;
    const diceParse = utils.parseDiceString(text);
    if (this.actionData.baseAbility) {
      const baseAbility = this.ddbMonster.abilities[this.actionData.baseAbility];
      const baseAbilityMod = utils.calculateModifier(baseAbility.value ?? 10);
      const bonusMod = (diceParse.bonus && diceParse.bonus !== 0) ? diceParse.bonus - baseAbilityMod : 0;
      const useMod = (diceParse.bonus && diceParse.bonus !== 0) ? " + @mod " : "";
      const reParse = utils.diceStringResultBuild(diceParse.diceMap, diceParse.dice, bonusMod, useMod);
      result = reParse.diceString;
    } else {
      result = diceParse.diceString;
    }

    return result;
  }

  /** A bare "escape DC N" names no ability, so the shared outline offers Acrobatics or Athletics. */
  _generateEscapeCheck(hit: string) {
    const escape = hit.match(/escape DC ([0-9]+)/);
    if (escape) this.additionalActivities.push(DDBActivityFactoryMixin.escapeCheckOutline(escape[1]));
  }

  generateDamageInfo() {
    const hitIndex = this.strippedHtml.indexOf("Hit:");
    let hit = (hitIndex > 0)
      ? `${this.strippedHtml.slice(hitIndex)}`.trim()
      : `${this.strippedHtml}`.replace(this.fullName, "").trim();
    hit = hit.replace(/[–-–−]/g, "-");

    this.ddbMonsterDamage = new DDBMonsterDamage(hit, { ddbMonsterFeature: this });

    this.ddbMonsterDamage.generateDamage();
    this.ddbMonsterDamage.generateRegain();
    // a flat grant is read only as the monster's own, taken once: one shared with allies or an
    // area ("The druid and allies within the aura gain 9"), offered as a choice ("makes a Claw
    // attack or gains 5 temporary hit points"), or given each turn ("that starts its turn in that
    // area gains 5") is left to the GM
    if (!DDBMonsterDamage.regainPart(hit) && DDBMonsterDamage.isFlatTempHp(hit) && !this.#flatTempHpIsOwn) {
      this.ddbMonsterDamage.healingParts = [];
    }

    this.actionData.damageParts = this.ddbMonsterDamage.damageParts;
    this.actionData.versatileParts = this.ddbMonsterDamage.versatileParts;
    this.actionData.saveParts = this.ddbMonsterDamage.saveParts;
    this.actionData.healingParts = this.ddbMonsterDamage.healingParts;
    if (this.ddbMonsterDamage.levelBonus) this.levelBonus = true;
    if (this.ddbMonsterDamage.profBonus) this.profBonus = true;

    this._generateEscapeCheck(hit);

    if (this.ddbMonsterDamage.damageModeWarnings.length) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.monsterDamageWarnings", this.ddbMonsterDamage.damageModeWarnings);
    }

    // A renamed feat alternative occupies its original slot so later save/check IDs survive.
    if (this.#keepsDamageModeActivities && this.ddbMonsterDamage.replacesVersatile) this.#queueDamageModes();

    if (this.actionData.damageParts.length > 0 && this.templateType === "weapon") {
      // dnd5e adds the ability modifier to a weapon's base roll except for a spell attack made
      // with a natural weapon (Arcane Burst, Nightmare Touch), so that base keeps its parsed @mod
      const spellNaturalWeapon = this.spellAttack && this.weaponLookup?.weaponType === "natural";
      const basePart = this.actionData.damageParts[0];
      const base = DDBMonsterFeature.weaponDamagePart(basePart);
      if (spellNaturalWeapon && basePart.damageHasMod && !base.custom?.enabled) {
        const bonus = `${base.bonus ?? ""}`.trim();
        base.bonus = bonus === "" ? "@mod" : bonus.startsWith("-") ? `@mod - ${bonus.slice(1).trim()}` : `@mod + ${bonus}`;
      }
      this.actionData.damage.base = base;
    }
    if (this.#keepsDamageModeActivities && this.actionData.versatileParts.length > 0 && !this.enricher.noVersatile) {
      // dnd5e offers every attack mode of the weapon on each activity, so a thrown weapon's
      // two-handed roll says it is a melee attack (Aerisi's Windvane, a Dwarven Thrower)
      const thrownWeapon = this.templateType === "weapon" && !!this.actionData.properties.thr;
      this.additionalActivities.push(this.#versatileOutline(thrownWeapon ? "Wielded with two hands to make a melee attack." : ""));
    }
  }

  /** The roll an "or ... damage" alternative makes: the feature's own when it makes no attack. */
  get #versatileType(): "attack" | "save" | "damage" {
    return this.isAttack ? "attack" : this.isSave ? "save" : "damage";
  }

  /**
   * "Versatile" unless the alternative names a condition a damage mode would ("Bloodied Attack", or
   * "Bloodied" on a feature that makes no attack).
   */
  get #versatileName(): string {
    const condition = this.ddbMonsterDamage?.versatileCondition;
    const name = (condition ? monsterDamageModeName(condition) : null) ?? "Versatile";
    return this.#versatileType === "attack" ? name : name.replace(/ Attack$/, "");
  }

  /**
   * The alternative damage of an "or ... damage" hit as its own activity. A named alternative keeps
   * the id a Versatile activity of the same type would have, so links to it keep resolving. An
   * alternative on a feature that makes no attack ("deals 10 (2d6 + 3) necrotic damage ..., or 17
   * (4d6 + 3) necrotic damage if the creature is a Giant") keeps the feature's own roll.
   */
  #versatileOutline(defaultCondition = ""): IAdditionalActivityOutline {
    const name = this.#versatileName;
    const type = this.#versatileType;
    const condition = this.ddbMonsterDamage.versatileCondition || defaultCondition;
    return {
      name,
      type,
      options: {
        generateDamage: true,
        damageParts: this.actionData.versatileParts,
        includeBaseDamage: false,
        ...(condition ? { activationCondition: condition } : {}),
        ...(name !== "Versatile"
          ? { data: { _id: utils.namedIDStub("Versatile", { prefix: type, postfix: this.additionalActivities.length }) } }
          : {}),
      },
    };
  }

  /**
   * Damage a hit deals on later turns ("takes 21 (6d6) acid damage at the start of each of its
   * turns") is its own activity at that turn boundary, not part of the hit, as is damage taken on
   * escaping the hit's grapple. Queued last so the
   * ids of the activities before it do not move. A feature with an enricher that shapes its
   * activities is left to it: OngoingDamage, the swallow and attach enrichers build their own
   * later-turn damage, and an activity override would rename this one into a copy of the attack.
   */
  #queueRecurringDamage() {
    const damage = this.ddbMonsterDamage;
    if (!damage || damage.recurringParts.length === 0 || !this.enricher.addAutoAdditionalActivities) return;
    const override = this.enricher.activity;
    // a primaryOnly override (a placed zone's area) never reaches the extra activities
    const overridesExtras = !!override && override.primaryOnly !== true && Object.keys(override).length > 0;
    if ((this.enricher.additionalActivities ?? []).length > 0 || overridesExtras || this.enricher.type) return;
    // each creature still affected by an area takes it wherever it now stands, so the area the save
    // was made in is not placed again; a hit's own target is kept
    const area = !!this.getTarget({ mutateRange: false }).template?.type;
    // "takes 5 (1d10) slashing damage if it escapes from the grapple" waits on the escape, not a turn
    const onEscape = damage.recurringTiming === "special" && DDBMonsterDamage.ESCAPE_DAMAGE_CLAUSE.test(damage.recurringCondition);
    this.additionalActivities.push({
      name: onEscape ? "Escape Damage" : "Ongoing Damage",
      type: "damage",
      options: {
        // the condition the hit imposed stays on the hit; the later-turn roll must not reapply it
        noeffect: true,
        generateDamage: true,
        damageParts: damage.recurringParts.map((part) => part.part),
        includeBaseDamage: false,
        generateConsumption: false,
        activationOverride: { type: damage.recurringTiming, value: null, condition: damage.recurringCondition },
        ...(area
          ? {
            targetOverride: {
              template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
              affects: { count: "1", type: "creature", choice: false, special: "" },
              prompt: false,
              override: false,
            },
          }
          : {}),
      },
    });
  }

  /**
   * An attack's "Miss: 3 (1d6) Acid damage" or "Hit or Miss: The fluxcharger takes 5 (1d10) force
   * damage" is not the hit's damage: it is its own damage activity, rolled after the attack. A
   * save in the clause keeps its rolls on the save activity.
   */
  #queueMissDamage() {
    const damage = this.ddbMonsterDamage;
    if (!damage || damage.missParts.length === 0 || !this.enricher.addAutoAdditionalActivities) return;
    if ((this.enricher.additionalActivities ?? []).length > 0 || this.enricher.type) return;
    const hitOrMiss = damage.missLabel === "Hit or Miss Damage";
    this.additionalActivities.push({
      name: damage.missLabel,
      type: "damage",
      options: {
        noeffect: true,
        generateDamage: true,
        damageParts: damage.missParts,
        includeBaseDamage: false,
        generateConsumption: false,
        activationOverride: {
          type: "special",
          value: null,
          condition: hitOrMiss ? "After the attack, whether it hits or misses" : "When the attack misses",
        },
        ...(damage.missSelf
          ? {
            targetOverride: this.#selfTarget,
            rangeOverride: { value: null, units: "self", special: "" },
          }
          : {}),
      },
    });
  }

  /**
   * "regains hit points equal to that amount", "regains a number of hit points equal to half the
   * necrotic damage dealt", "regains hp equal to that amount" (Tome of Beasts writes "hp")
   */
  static DAMAGE_DEALT_HEAL = /\b(?:re)?gains? (?:a number of )?(?:hit points|hp) equal to (?:half |twice )?(?:(?:the|that) (?:amount of |total )?)?(?:(?:\w+ )?damage|amount|number|total)\b/i;

  /**
   * "gains temporary hit points equal to the damage dealt", "equal to half that necrotic damage",
   * "gains temporary hp equal to the single highest amount of psychic damage dealt": damage the
   * monster deals, not damage it absorbs ("instead gains ... equal to half the damage").
   */
  static DAMAGE_DEALT_TEMP_HP = /\bgains? (?:a number of )?temporary (?:hit points|hp) equal to (?:half (?:of )?|twice )?(?:that (?:\w+ )?damage|the (?:total |extra |single highest amount of )?(?:\w+ )?damage (?:dealt|done|taken))\b/i;

  /**
   * A 2024 outcome label leading a sentence ("Failure or Success: ", "Hit: "), with the doubled
   * spaces an emphasis tag leaves in the stripped text.
   */
  static OUTCOME_LABEL = /^\s*(?:(?:Failure|Success)\s+or\s+(?:Failure|Success)|Hit\s+or\s+Miss|Failure|Success|Hit|Miss):\s*/i;

  /**
   * "hit point maximum is reduced by an amount equal to the necrotic damage taken", and Tome of
   * Beasts' "its hp maximum is (also) reduced by that amount", "by half the amount of acid damage
   * dealt", "by the total necrotic damage dealt"
   */
  // "The target's Hit Points maximum decreases" (Yithian's Sup) misspells it, and the eater of dust's
  // Maw-Arm drops the article ("reduced by amount equal to")
  static HP_MAX_REDUCTION = /\b(?:hit points?|hp) maximum (?:is )?(?:also )?(?:reduced|decreases) by (?:(?:an )?amount equal to (?:half )?(?:the |that )(?:\w+ )?damage|that amount|(?:half )?the (?:amount of |total )(?:\w+ )?damage)\b/i;

  /**
   * A drain whose size is the damage just rolled ("the target's hit point maximum is reduced by an
   * amount equal to the necrotic damage taken, and the vampire regains hit points equal to that
   * amount") cannot be passed from one roll to the next, so each part is its own activity rolling
   * 0, with the amount entered as the situational bonus: a "maximum" damage roll lowers the
   * target's hit point maximum, and a self heal restores the monster. Neither is a midi-qol
   * "other activity": a 0 roll after every hit does nothing, and a second candidate would stop
   * midi picking the attack's own save.
   */
  #queueDamageDealtDrains() {
    if (!this.enricher.addAutoAdditionalActivities || this.enricher.type) return;
    // an enricher's extra heal or damage is its own reading of the drain; a summon beside the
    // attack (a vampire's Spawn rising) is not
    const extraTypes = new Set((this.enricher.additionalActivities ?? []).map((extra) => extra.init?.type ?? ""));
    // a spell list's "(and the ghost regains hit points equal to ...)" note belongs to the spell
    if ((/^(?:Innate )?Spellcasting\b/).test(this.originalName)) return;
    const sentences = this.strippedHtml.replace(DDBDescriptions.GLUED_SENTENCE, " ").split(/(?<=[.!?])\s+/);
    const zeroPart = (type: string): I5eDamagePart => ({
      ...SystemHelpers.buildDamagePart({ type }),
      custom: { enabled: true, formula: "0" },
    });
    const special = (condition: string) => ({ type: "special", value: null, condition }) as I5eActivityActivation;
    const notOther = (): Partial<I5eActivity> => ({ midiProperties: { otherActivityCompatible: false } });

    const reduction = extraTypes.has("damage") ? undefined : sentences.find((part) => DDBMonsterFeature.HP_MAX_REDUCTION.test(part));
    // dnd5e clears a reduced maximum on a long rest; "lasts until the target finishes a short or
    // long rest" is left for the GM to read
    // the next sentence that says how long it lasts, past a success clause between them
    // ("Success: Half damage only.", "On a successful save, the target takes half damage.")
    const following = reduction ? sentences.slice(sentences.indexOf(reduction) + 1) : [];
    const lasts = following.slice(0, 3).find((part) => (/\b(?:the|this)(?: hit point maximum)? reduction lasts\b/i).test(part));
    // "Its hp maximum is also reduced by that amount." names the damage in the sentence before it
    const reductionMatch = reduction ? DDBMonsterFeature.HP_MAX_REDUCTION.exec(reduction) : null;
    const antecedent = reduction && reductionMatch && (/\bthat amount\b/i).test(reductionMatch[0])
      && !(/\bdamage\b/i).test(reduction.slice(0, reductionMatch.index))
      ? sentences[sentences.indexOf(reduction) - 1]
      : undefined;
    if (reduction && !Object.values(this.data.system.activities ?? {}).some((activity) =>
      "damage" in activity && (activity.damage?.parts ?? []).some((part) => [...(part.types ?? [])].includes("maximum")))) {
      this.additionalActivities.push({
        name: "Hit Point Maximum Reduction",
        type: "damage",
        options: {
          noeffect: true,
          generateDamage: true,
          damageParts: [zeroPart("maximum")],
          includeBaseDamage: false,
          generateConsumption: false,
          activationOverride: special(`${antecedent ? `${antecedent.trim()} ` : ""}${reduction.trim()}${lasts ? ` ${lasts.trim()}` : ""} (enter the reduction as the situational bonus)`),
          data: notOther(),
        },
      });
    }

    if (extraTypes.has("heal")) return;
    const selfHeal = (regex: RegExp, name: string, type: string, amount: string) => {
      const sentence = sentences.find((part) => regex.test(part));
      const verb = sentence ? regex.exec(sentence) : null;
      // a 2024 outcome label ("Failure or Success: The reveler gains") is no choice of recipient
      const before = sentence?.slice(0, verb?.index).replace(DDBMonsterFeature.OUTCOME_LABEL, "");
      if (!sentence || !verb || !this.#subjectIsMonster(before ?? "")) return;
      this.additionalActivities.push({
        name,
        type: "heal",
        options: {
          noeffect: true,
          generateDamage: false,
          includeBaseDamage: false,
          generateHealing: true,
          healingPart: zeroPart(type),
          generateConsumption: false,
          activationOverride: special(`${sentence.trim()} (enter the ${amount} as the situational bonus)`),
          targetOverride: this.#selfTarget,
          rangeOverride: { value: null, units: "self", special: "" },
          data: notOther(),
        },
      } as IAdditionalActivityOutline);
    };
    selfHeal(DDBMonsterFeature.DAMAGE_DEALT_HEAL, "Regain Hit Points", "healing", "hit points regained");
    selfHeal(DDBMonsterFeature.DAMAGE_DEALT_TEMP_HP, "Temporary Hit Points", "temphp", "temporary hit points gained");
  }

  /**
   * Marks a feature that rolls an attack, save or damage as magical when its text says its own
   * effect is magic (a magical eye ray, a creature that "magically emits psychic energy"), so
   * Magic Resistance and similar traits apply to it. A weapon attack keeps its damage nonmagical
   * unless the text makes the attack itself magical: a curse riding on a claw is magic, the claw
   * is not, so it only carries midi's magic effect property.
   */
  _markOwnMagic() {
    const rolls = Object.values(this.data.system.activities ?? {})
      .some((activity) => ["attack", "save", "damage"].includes(activity.type ?? ""));
    if (!rolls) return;
    const magicalAttack = DDBDescriptions.declaresOwnAttackMagical(this.strippedHtml);
    if (!magicalAttack && !DDBDescriptions.describesOwnMagic(this.strippedHtml)) return;
    foundry.utils.setProperty(this.data, "flags.midiProperties.magiceffect", true);
    if (!magicalAttack && this.data.type === "weapon") return;
    this.data.system.properties = utils.addToProperties(
      this.data.system.properties as (TWeaponProperties | TFeatProperties)[], "mgc",
    ) as typeof this.data.system.properties;
    foundry.utils.setProperty(this.data, "flags.midiProperties.magicdam", true);
  }

  /**
   * Later-turn damage is taken out of the hit parts, so when neither the Ongoing Damage activity
   * nor the feature's enricher rolls it (an enricher that sets a type or its own activities
   * declines the queue), the damage is on no activity at all. Recorded as a damage warning so the
   * monster audit reports it.
   */
  #warnUnbuiltRecurringDamage() {
    const damage = this.ddbMonsterDamage;
    if (!damage || damage.recurringParts.length === 0 || !("activities" in this.data.system)) return;
    const signature = (part: Partial<I5eDamagePart>) => JSON.stringify([
      part.number ?? null, part.denomination ?? null, part.bonus ?? "", part.custom?.formula ?? "",
      [...(part.types ?? [])].sort(),
    ]);
    const built = new Set(Object.values(this.data.system.activities ?? {})
      .flatMap((activity) => ("damage" in activity ? activity.damage?.parts : undefined) ?? [])
      .map((part) => signature(part)));
    const missing = damage.recurringParts.filter((part) => !built.has(signature(part.part)));
    if (missing.length === 0) return;
    damage.damageModeWarnings.push(
      `Later-turn damage not built (${missing.map((part) => part.damageString).join(", ")}): the enricher shapes this feature's activities`,
    );
    foundry.utils.setProperty(this.data, "flags.ddbimporter.monsterDamageWarnings", damage.damageModeWarnings);
  }

  /**
   * Dictionary natural weapons (Bite, Claw) drop the feature path's Versatile activity, so an
   * alternative such as "or 3 (1d6) piercing damage if the swarm has half of its hit points or
   * fewer" would be lost. A weapon whose hit adds no modifier ("3 (1d6) bludgeoning damage, or 4
   * (1d8) bludgeoning damage if used with two hands") rolls its parts without the base damage, so
   * dnd5e's versatile mode, which only steps the base die, has nothing to change and the two-handed
   * roll needs its own activity too. It is queued last so the ids of the activities before it do
   * not move.
   */
  #queueNaturalWeaponAlternative() {
    if (this.#keepsDamageModeActivities) return;
    const noModWeapon = this.actionData.damageParts.length > 0
      && this.actionData.damageParts.every((part) => !part.damageHasMod);
    if (this.weaponLookup?.weaponType !== "natural" && !noModWeapon) return;
    if (!this.enricher.addAutoAdditionalActivities || this.enricher.noVersatile) return;
    if (this.actionData.versatileParts.length === 0) return;
    // dnd5e offers every attack mode of the weapon on every activity, a thrown spear's Throw too,
    // so the two-handed roll says when it applies
    const twoHanded = this.weaponLookup?.weaponType !== "natural" && !this.ddbMonsterDamage.versatileCondition;
    this.additionalActivities.push(this.#versatileOutline(twoHanded ? "Wielded with two hands to make a melee attack." : ""));
  }

  /**
   * The attack bonus of a mode whose to-hit the stat block prints apart ("+2 to hit (+4 to hit with
   * shillelagh)"): the attack's own bonus plus the difference, since the mode keeps the attack's
   * ability. Null when the text gives the mode no to-hit of its own.
   */
  #modeAttackBonus(condition: string): string | null {
    if (!condition) return null;
    const escaped = condition.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`\\(\\s*([+-]\\d+) to hit ${escaped}\\s*\\)`, "i").exec(this.strippedHtml.replace(/[−–]/g, "-"));
    if (!match) return null;
    const bonus = Number(this.actionData.extraAttackBonus ?? 0) + Number(match[1]) - this.toHit;
    return bonus === 0 ? "" : `${bonus}`;
  }

  /**
   * dnd5e's two-handed mode on a Versatile weapon rolls the weapon's versatile part, stepping the
   * base die and copying its dice count and types but not its bonus. A base bonus that is not the
   * ability modifier ("+3 Longsword") is carried onto that part, leaving the die to dnd5e.
   */
  #twoHandedDamage(): I5eDamagePart | null {
    const base = this.actionData.damage.base;
    if (!this.actionData.properties.ver || !base?.denomination || !base.bonus) return null;
    return {
      number: null,
      denomination: 0,
      bonus: base.bonus,
      types: [...(base.types ?? [])],
      custom: { enabled: false, formula: "" },
      scaling: { mode: "", number: null, formula: "" },
    };
  }

  /**
   * The weapon's parsed damage, with its two-handed part when it needs one, its range, and its
   * weapon type: an attack left on dnd5e's simpleM default would lose a printed range to a 5 ft
   * reach, as dnd5e keeps a range only on ranged, thrown or natural weapons.
   */
  #applyWeaponDamage() {
    if ((this.weaponAttack || this.spellAttack) && this.actionData.weaponType) {
      this.data.system.type.value = this.actionData.weaponType;
    }
    this.weaponData.system.damage = this.actionData.damage;
    const twoHanded = this.#twoHandedDamage();
    if (twoHanded) this.weaponData.system.damage.versatile = twoHanded;
    this.weaponData.system.range = this.actionData.range;
  }

  /** New modes append after existing outlines; replacements are queued in the old versatile slot. */
  #queueDamageModes() {
    if (this.#damageModeQueued || !this.enricher.addAutoAdditionalActivities || this.enricher.noVersatile) return;
    this.#damageModeQueued = true;
    // On a feature, the first replacing mode is the "or ... damage" roll that used to be its
    // Versatile activity, so it takes that activity's id and slot and links to it keep resolving.
    const versatileMode = this.#keepsDamageModeActivities && this.ddbMonsterDamage.replacesVersatile
      ? this.ddbMonsterDamage.damageModes.find((mode) => mode.operation === "replace")
      : undefined;
    const damage = this.ddbMonsterDamage;
    for (const mode of damage.damageModes) {
      // a creature-only critical extra (Durnan's) is not rolled against an object
      const sharedCritical = damage.criticalCreatureOnly && mode.name === "Attack against Object" ? "" : damage.criticalDamage;
      const criticalDamage = [sharedCritical, mode.criticalDamage].filter((formula) => formula !== "").join(" + ");
      const attackBonus = this.#modeAttackBonus(mode.condition);
      const data = {
        ...(mode === versatileMode
          ? { _id: utils.namedIDStub("Versatile", { prefix: "attack", postfix: this.additionalActivities.length }) }
          : {}),
        ...(attackBonus !== null ? { attack: { bonus: attackBonus } } : {}),
      };
      // A weapon's extra damage on top of its own hit ("plus 3 (1d6) force damage if the reigar is
      // wearing its talarith") keeps the weapon's base damage, so dnd5e's two-handed mode still
      // steps its die; only the extras are parts
      const base = this.actionData.damageParts[0];
      const keepsBase = this.templateType === "weapon" && mode.operation === "add"
        && !!base?.damageHasMod && base.includesDice
        && mode.damageParts[0]?.damageString === base.damageString;
      const parts = keepsBase ? mode.damageParts.slice(1) : mode.damageParts;
      this.additionalActivities.push({
        name: mode.name,
        type: "attack",
        options: {
          generateDamage: true,
          includeBaseDamage: keepsBase,
          activationCondition: mode.condition,
          criticalDamage,
          ...(Object.keys(data).length > 0 ? { data } : {}),
          damageParts: parts.map((part) => SystemHelpers.buildDamagePart({
            damageString: part.damageString, types: part.damageTypes,
          })),
        },
      });
    }
  }

  getActionType(): TActivationCost {
    let action: TActivationCost;
    // villain is not a real activation cost; the villain case is rewritten below
    action = `${this.type}` as TActivationCost;
    const actionAction = this.strippedHtml.toLowerCase().match(/as (a|an) action/);
    // "the ghost ends it as a Bonus Action", "until the necrichor leaves it as a Bonus Action", "until
    // the vampire dismisses them as a bonus action", "can revert to its true form as a bonus action":
    // the Bonus Action ends the effect, and the feature keeps its own activation
    const bonusAction = this.strippedHtml.toLowerCase()
      .replace(/\b(?:ends?|leaves?|dismiss(?:es)?|reverts?)\b[^.]{0,30}?\bas a bonus action/g, "")
      // "the orc can then make one attack as a bonus action", "can also immediately cast thunderwave
      // as a bonus action": a follow-up Bonus Action after the feature, which keeps its own activation
      // ("can also make a bite attack as a bonus action on each of its turns" is a standing one)
      .replace(/\bcan (?:also|then)\b[^.]{0,60}?\bas a bonus action(?! on each of)/g, "")
      // "can use a bonus action to command its mount": the rider's Bonus Action
      .match(/as a bonus action|\buse a bonus action to command\b/);
    // "the target can attack an ally as a reaction", "allows each ally to make one attack as a
    // reaction", "the steeder can make a melee attack as a reaction": another creature's reaction,
    // so the feature keeps its section's activation
    const reAction = this.strippedHtml.toLowerCase()
      .replace(/\b(?:(?:the|that|each|an?) (?:target|ally|allies)|that creature)(?: each)? can\b[^.]{0,60}?\bas a reaction/g, "")
      .replace(/\b(?:allows?|allowing|let|lets|instructs?|commands?)\b[^.]{0,200}?\bas a reaction/g, "")
      .replace(/\b(?:mount|steeder)\b[^.]{0,80}?\bas a reaction/g, "")
      .match(/as a reaction/);
    // e.g. mephit death. Only a trait is reclassified: an action with a kill rider ("if the target
    // dies", "until it dies") keeps its section's activation.
    const deathDie = this.type === "special" && this.strippedHtml.toLowerCase().match(/(creature|target|it) dies/);
    if (bonusAction) {
      action = "bonus";
    } else if (reAction) {
      action = "reaction";
    } else if (deathDie) {
      action = "special";
    } else if (actionAction && this.type !== "reaction") {
      // a reaction's "as an action" is someone else's ("until the creature succeeds on a DC 12
      // Strength (Athletics) check as an action to pull it out")
      action = "action";
    }
    const lowerText = this.strippedHtml.toLowerCase();
    const startOfTurn = lowerText.match(/at the start of each of (?:its|his|her) turn|at the start of (?:its|his|her) turn/i);
    // "at the start of each of its turns, it chooses whether the cloak is active" picks a mode, and
    // the saving throw the cloak forces comes on another trigger (a creature starting its turn in
    // it); a toggle with no save keeps its turn-start utility
    const turnStartChoiceSave = (/at the start of (?:each of )?(?:its|his|her) turns?, [^.]{0,40}?\bchooses?\b/).test(lowerText)
      && (/\bsaving throw\b/).test(lowerText);
    // "While in a forest, the vine lord regains 10 hp at the start of its turn" heals or harms only
    // in a place, so it is a special activation rather than every turn's ("While in combat" is not a
    // place, and a reminder the parser builds no roll for, such as "loses 1d6 hit points", keeps its
    // turn start)
    const turnSentence = lowerText.split(/(?<=[.!?])\s+/).find((sentence) => (/at the start of (?:each of )?(?:its|his|her) turns?/).test(sentence)) ?? "";
    const placeGated = (/^while (?:it is )?in\b(?! combat\b)/).test(turnSentence)
      && (DDBMonsterDamage.REGAIN_EXPRESSION.test(turnSentence) || (/\btakes? \d+(?: \([^)]*\))? \w+ damage\b/).test(turnSentence));
    if (this.type === "special" && startOfTurn && !turnStartChoiceSave) {
      action = placeGated ? "special" : "turnStart";
    }
    if (this.type === "lair") action = "lair";
    else if (this.type === "mythic") action = "mythic";
    else if (this.type === "villain") action = "special";
    else if (this.type === "legendary") action = "legendary";
    return action;
  }


  /**
   * The recharge range from the feature's title, "(Recharge 5–6; Requires at Least Two Heads)" or
   * "(Recharge 5–6, True Form Only)" carrying a note after it, or from the start of its text, where
   * some third-party blocks print it after the bold title: "<strong>Ashen Breath.</strong> (Recharge 5-6). The ...".
   */
  static matchRecharge(fullName: string, text: string): RegExpMatchArray | null {
    return fullName.toLowerCase().match(/(?:\(|; )recharge ([0-9–\u2014−-]+)[);,]/)
      ?? text.trim().toLowerCase().match(/^\(recharge ([0-9–\u2014−-]+)\)/);
  }

  #matchRecharge(): RegExpMatchArray | null {
    return DDBMonsterFeature.matchRecharge(this.fullName, this.strippedHtml);
  }

  _getRechargeRecovery(): I5eSystemLimitedUsesRecovery | undefined {
    const matches = this.isRecharge;
    if (!matches) return undefined;
    const value = matches[1].replace(/[–\u2014−]/, "-").split("-").shift();
    return {
      period: "recharge",
      formula: value,
      type: "recoverAll",
    };
  }


  getUses(name = false) {
    const uses: I5eSystemLimitedUses & { recovery: I5eSystemLimitedUsesRecovery[] } = {
      spent: null,
      max: null,
      recovery: [],
    };

    const recovery: I5eSystemLimitedUsesRecovery = {
      period: "",
      type: "recoverAll",
      formula: undefined,
    };

    // a title's count may carry a lair variant ("3/Day, or 4/Day in Lair"), a lowercase period
    // ("1/day"), a rest ("2/Short Rest", "3/Short or Long Rest" and "1/Rest": a short rest restores
    // them) or a trailing note ("3/Day; 3rd-Level Spell"), sometimes with a stray space ("1/Day )")
    // or with the parenthesis closing outside the title's markup ("<em>Brew (1/Day</em>)."); the
    // first count is the plain one
    const usesSearch = name
      ? /(\d+)\/(\w+)(?: or Long)?(?: Rest)?(?:<\/\w+>)*(?:\s*[),;]|\s*$| in )/
      : /\((\d+)\/(\w+)(?: or Long)?(?: Rest)?\)/;
    // the stripped name has lost "(Mythic Trait; Recharges after a Short or Long Rest)"
    const matchString = name
      ? this.titleHTML || this.fullName || this.name
      : this.strippedHtml;
    const usesMatch = matchString.match(usesSearch);
    if (usesMatch && usesMatch[2].toLowerCase() !== "turn") {
      uses.spent = 0;
      uses.max = `${usesMatch[1]}`;
      recovery.period = "day";
      const perMatch = DICTIONARY.monsters.resets.find((reset) => reset.id === usesMatch[2]);
      if (perMatch && perMatch.value) recovery.period = perMatch.value;
    } else {
      const shortLongRegex = DDBMonsterFeature.RECHARGES_AFTER_REST;
      const rechargeMatch = matchString.match(shortLongRegex);
      if (rechargeMatch) {
        recovery.period = rechargeMatch[1].toLowerCase() === "long" ? "lr" : "sr";
        uses.max = "1";
      } else if (name && DDBMonsterFeature.RECHARGES_AFTER_OTHER.test(matchString)) {
        uses.spent = 0;
        uses.max = "1";
      }
    }

    if (recovery.period) {
      uses.recovery.push(recovery);
    }

    const recharge = this._getRechargeRecovery();
    if (recharge) {
      uses.recovery.push(recharge);
      if (uses.max === null) uses.max = "1";
      uses.spent = 0;
      this.actionData.consumptionValue = "1";
    }

    // if (!name && uses.max === null && uses.recovery.length === 0) {
    //   return this.getUses(true);
    // }

    return uses;
  }

  /**
   * The legendary cost in the feature's own title, else at the head of its text. DDB sometimes
   * glues the next options into the text ("Move. ... Wave (Costs 2 Actions). ..."), and a cost
   * further in belongs to one of them. Titles also print "(Cost 2 Actions)", "(Costs 3 Uses)" and a bare "(2 Actions)";
   * a bare "(2 uses)" is a use limit, not a cost. A semicolon may follow the cost ("(Costs 2 Actions;
   * Roc Form Only)").
   */
  getActivationValue() {
    const titleCost = /\((?:costs? ([0-9]+) (?:actions?|uses?)|([0-9]+) actions?)[);]/i;
    const titleMatch = `${this.fullName ?? ""} ${this.name}`.match(titleCost);
    if (titleMatch) return parseInt(titleMatch[1] ?? titleMatch[2]);
    const textMatch = this.strippedHtml.match(/^[^.]{0,80}?\(costs? ([0-9]+) (?:actions?|uses?)\)/i);
    if (textMatch) return parseInt(textMatch[1]);
    return null;
  }

  /**
   * 2024 stat blocks print a reaction as "Trigger: <when>. Response: <what>.", or "Response" and a
   * dash (or a spaced hyphen) before the save line when the response is a saving throw. A few
   * homebrew blocks close the trigger with "Effect:", "Failure:" or "Success:" instead. The trigger
   * sentence is the reaction's activation condition.
   */
  static REACTION_TRIGGER = /\bTrigger:\s*(?<trigger>.+?)\s*(?=\b(?:Response|Effect|Failure|Success)\s*(?:[:\u2014\u2013]|-\s)|$)/s;

  get reactionTrigger(): string | null {
    const trigger = this.strippedHtml.match(DDBMonsterFeature.REACTION_TRIGGER)?.groups?.trigger?.trim();
    // DDB sometimes ends the trigger with the colon meant for "Response:" (2024 Hobgoblin Warlord)
    return trigger?.replace(/\s*:$/, ".") || null;
  }

  getActivation(): I5eActivityActivation {
    const activation: I5eActivityActivation = foundry.utils.deepClone(this.actionData.activation);
    activation.value = this.getActivationValue() ?? undefined;
    activation.type = this.getActionType();
    if (activation.type === "reaction" && !activation.condition) {
      activation.condition = this.reactionTrigger ?? activation.condition;
    }
    return activation;
  }

  getFeatSave() {
    this.actionData.save = this.descriptionSave;
    return this.actionData.save;
  }

  getReach(): number | null {
    const reachSearch = /reach\s*(\s*\d+\s*)\s*ft/;
    const match = this.strippedHtml.match(reachSearch);
    if (!match) return null;
    const value = parseInt(match[1].trim());
    if (value === 5) return null;
    return value;
  }

  getRange(): I5eWeaponRange {
    const range: I5eWeaponRange = {
      value: null,
      long: null,
      units: "",
      reach: this.getReach(),
    };

    // DDB sometimes prints "ranged 20/60 ft." or "reach 80/320 ft." for "range 20/60 ft.", and
    // "feet" for "ft."; a normal and long distance pair is always a range
    const rangeSearch1 = /(?:ranged?|reach)\s*(\d+)\s*\/\s*(\d+)\s*(?:ft|feet)/;
    const rangeSearch2 = /ranged?\s*(\d+)\s*(?:ft|feet)[.]*\s*\/\s*(\d+)\s*(?:ft|feet)/;
    const rangeSearch3 = /ranged?\s*(\d+)\s*(:?ft|feet)/;
    const reachSearch = /reach\s*(\d+)\s*(:?ft|feet)/;
    const withinSearch = /within\s*(\d+)\s*(:?ft|feet)/;

    const matches1 = this.strippedHtml.match(rangeSearch1);
    const matches2 = this.strippedHtml.match(rangeSearch2);
    const matches3 = this.strippedHtml.match(rangeSearch3);
    const reachMatch = this.strippedHtml.match(reachSearch);
    const withinMatch = this.strippedHtml.match(withinSearch);

    if (matches1) {
      range.value = parseInt(matches1[1]);
      range.long = parseInt(matches1[2]);
      range.units = "ft";
    } else if (matches2) {
      range.value = parseInt(matches2[1]);
      range.long = parseInt(matches2[2]);
      range.units = "ft";
    } else if (matches3) {
      range.value = parseInt(matches3[1]);
      range.units = "ft";
    } else if (reachMatch) {
      const value = parseInt(reachMatch[1]);
      if (this.templateType === "weapon") {
        if (value > 5) this.actionData.properties.rch = true;
        range.reach = value;
      } else {
        range.value = value;
      }
      range.units = "ft";
    } else if (withinMatch) {
      range.value = parseInt(withinMatch[1]);
      range.units = "ft";
    } else {
      if (this.meleeAttack) {
        range.value = 5;
        range.units = "ft";
      }
    }

    return range;
  }

  checkAbility(abilitiesToCheck: T5eAbility[]) {
    const result: { success: boolean; ability: T5eAbility | null; proficient: boolean | null } = {
      success: false,
      ability: null,
      proficient: null,
    };

    for (const ability of abilitiesToCheck) {
      const monsterAbility = this.ddbMonster.abilities[ability];
      const abilityMod = utils.calculateModifier(monsterAbility.value ?? 10);
      if (this.toHit == (this.ddbMonster.proficiencyBonus ?? 0) + abilityMod) {
        result.success = true;
        result.ability = ability;
        result.proficient = true;
        break;
      } else if (this.toHit == abilityMod) {
        result.success = true;
        result.ability = ability;
        result.proficient = false;
        break;
      }
    }

    return result;
  }

  /** Sort comparator putting proficient ability readings before non-proficient ones. */
  static #byProficiency(a: { proficient: boolean | null }, b: { proficient: boolean | null }): number {
    return Number(b.proficient === true) - Number(a.proficient === true);
  }

  checkAbilities(abilitiesToCheck: T5eAbility[], negatives = false) {
    const results = abilitiesToCheck.map((ability) => {
      const result: {
        success: boolean;
        ability: T5eAbility;
        proficient: boolean | null;
        bonus: number;
      } = {
        success: false,
        ability,
        proficient: null,
        bonus: 0,
      };
      const monsterAbility = this.ddbMonster.abilities[ability];
      const abilityMod = utils.calculateModifier(monsterAbility.value ?? 10);
      if (this.toHit > (this.ddbMonster.proficiencyBonus ?? 0) + abilityMod) {
        result.success = true;
        result.proficient = true;
        result.bonus = this.toHit - (this.ddbMonster.proficiencyBonus ?? 0) - abilityMod;
      } else if (this.toHit > abilityMod) {
        result.success = true;
        result.proficient = false;
        result.bonus = this.toHit - abilityMod;
      } else if (negatives) {
        result.success = true;
        result.proficient = false;
        result.bonus = this.toHit - abilityMod;
      }
      return result;
    });

    return results;
  }


  generateWeaponAttackInfo() {
    const abilities: T5eAbility[] = ["str", "dex", "int", "wis", "cha", "con"];
    let initialAbilities: T5eAbility[];
    let weaponAbilities: T5eAbility[] = ["str", "dex"];
    const spellAbilities: T5eAbility[] = ["cha", "wis", "int"];

    // we have a weapon name match so we can infer a bit more
    const weaponLookup = this.weaponLookup;
    if (weaponLookup) {
      for (const [key, value] of Object.entries(weaponLookup.properties)) {
        // logger.info(`${key}: ${value}`);
        (this.actionData.properties as Record<string, any>)[key] = value;
      }
      const strMod = utils.calculateModifier(this.ddbMonster.abilities["str"].value ?? 10);
      const dexMod = utils.calculateModifier(this.ddbMonster.abilities["dex"].value ?? 10);
      const versatileWeapon = this.actionData.properties.ver && dexMod > strMod;
      // weapons read from the attack's text keep a feature's choice of both abilities, so the
      // printed to-hit decides (a finesse "+1 Rapier", a thrown rock, a sprite's tiny sword)
      if (this.#derivedWeapon) {
        weaponAbilities = ["str", "dex"];
      } else if (versatileWeapon || weaponLookup.actionType == "rwak") {
        weaponAbilities = ["dex"];
      } else if (weaponLookup.actionType == "mwak") {
        weaponAbilities = ["str"];
      }
      this.actionData.weaponType = weaponLookup.weaponType;

      const characterWeapon = DICTIONARY.actor.proficiencies.find((w) => w.name === weaponLookup.name);
      if (characterWeapon) {
        if (characterWeapon?.ammunitionType) {
          foundry.utils.setProperty(this.data, "system.ammunition.type", characterWeapon.ammunitionType);
        }
        if (characterWeapon?.mastery) {
          foundry.utils.setProperty(this.data, "system.mastery", characterWeapon.mastery);
        }
        if (characterWeapon?.foundryValue) {
          this.actionData.baseWeapon = characterWeapon.foundryValue;
          foundry.utils.setProperty(this.data, "system.type.baseItem", characterWeapon.foundryValue);
        }
      }

    } else if (this.meleeAttack) {
      this.actionData.weaponType = "simpleM";
    } else if (this.rangedAttack) {
      this.actionData.weaponType = "simpleR";
    }

    // the attack activity leaves a "Melee or Ranged" weapon at the Default attack type, and dnd5e
    // only offers the ranged (Thrown) attack mode on a typed weapon with the thrown property
    if (this.templateType === "weapon" && this.weaponAttack && this.meleeAttack && this.rangedAttack) {
      this.actionData.properties.thr = true;
    }

    if (this.strippedHtml.includes("is a magic weapon attack")) {
      this.actionData.properties["mgc"] = true;
      foundry.utils.setProperty(this.data, "flags.midiProperties.magicdam", true);
    }

    if (this.spellAttack) {
      initialAbilities = spellAbilities;
    } else if (this.weaponAttack) {
      initialAbilities = weaponAbilities;
    } else {
      initialAbilities = abilities;
    }

    // force companions to null and proficient
    if (this.yourSpellAttackModToHit) {
      this.actionData.baseAbility = null;
      this.actionData.proficient = true;
    } else if (this.weaponAttack || this.spellAttack) {
      // check most likely initial attacks - str and dex based weapon, mental for spell
      const checkInitialAbilities = this.checkAbility(initialAbilities);
      if (checkInitialAbilities.success) {
        this.actionData.baseAbility = checkInitialAbilities.ability;
        this.actionData.proficient = checkInitialAbilities.proficient ?? false;
      }

      // okay lets see if its one of the others then! A "+1 Handaxe" names its bonus, so its
      // to-hit only matches another ability by accident; the magic bonus check below finds it.
      if (!this.actionData.baseAbility && !this.#bonusWeapon) {
        const checkAllAbilities = this.checkAbility(abilities);
        if (checkAllAbilities.success) {
          this.actionData.baseAbility = checkAllAbilities.ability;
          this.actionData.proficient = checkAllAbilities.proficient ?? false;
        }
      }

      // okay, some oddity, maybe magic bonus, lets calculate one!
      // we are going to assume it's dex or str based.
      if (!this.actionData.baseAbility) {
        const magicAbilities = this.checkAbilities(initialAbilities);

        // proficient readings first, then the smallest unexplained bonus
        const filteredAbilities = magicAbilities.filter((ab) => ab.success == true)
          .sort((a, b) => DDBMonsterFeature.#byProficiency(a, b) || a.bonus - b.bonus);

        // fine lets use the first hit
        if (filteredAbilities.length >= 1 && filteredAbilities[0].success) {
          this.actionData.baseAbility = filteredAbilities[0].ability;
          this.actionData.proficient = filteredAbilities[0].proficient ?? false;
          this.actionData.extraAttackBonus = filteredAbilities[0].bonus;
        }
      }

      // negative mods!
      if (!this.actionData.baseAbility) {
        logger.info(`Negative ability parse for ${this.ddbMonster.npc.name}, to hit ${this.toHit} with ${this.name}`);

        const magicAbilities = this.checkAbilities(initialAbilities, true);

        // proficient readings first, then the penalty closest to zero
        const filteredAbilities = magicAbilities.filter((ab) => ab.success == true)
          .sort((a, b) => DDBMonsterFeature.#byProficiency(a, b) || b.bonus - a.bonus);
        logger.debug("Filtered abilities", { filteredAbilities, html: this.strippedHtml });
        // fine lets use the first hit
        if (filteredAbilities.length >= 1 && filteredAbilities[0].success) {
          this.actionData.baseAbility = filteredAbilities[0].ability;
          this.actionData.proficient = filteredAbilities[0].proficient ?? false;
          this.actionData.extraAttackBonus = filteredAbilities[0].bonus;
        } else {
          logger.error("Unable to calculate attack!", { filteredAbilities, html: this.strippedHtml, ddbFeature: this });
        }
      }
    }
  }

  _targetsCreature() {
    const matchText = this.strippedHtml.replace(/[­––−-]/gu, "-").replace(/-+/g, "-");
    const creature = /You touch (?:a|one) (?:willing |living )?creature|target(?:\w+) (\w*) creature within|affecting one creature|creature you touch|a creature you|creature( that)? you can see|interrupt a creature|would strike a creature|creature of your choice|creature or object within range|cause a creature|creature must be within range|a creature in range|each creature within/gi;
    const creaturesRange = /(humanoid|monster|creature|target|beast)(s)? (or loose object )?(of your choice )?(that )?(you can see )?within range/gi;
    const targets = /attack against the target|at a target in range/gi;
    return matchText.match(creature)
      || matchText.match(creaturesRange)
      || matchText.match(targets);
  }


  /**
   * Derive an activity target from rules text, by default the whole feature.
   *
   * A multi-mode feature passes one section at a time: an eye ray table's Disintegration Ray
   * mentions a "10-foot cube" of an object, and read over the whole feature that cube would land
   * on every ray. `mutateRange` is off for a section so a "within N feet of you" match cannot
   * rewrite the feature's own range.
   */
  getTarget({ text = this.strippedHtml, mutateRange = true }: { text?: string; mutateRange?: boolean } = {}): I5eActivityTarget {
    // fully populated template/affects so the narrowing survives the regex branches below
    const target: I5eActivityTarget & {
      template: NonNullable<I5eActivityTarget["template"]>;
      affects: NonNullable<I5eActivityTarget["affects"]>;
    } = {
      template: {
        count: "",
        contiguous: false,
        type: "", // line
        size: "", // 60
        width: "",
        height: "",
        units: "ft", // ft
      },
      affects: {
        count: "",
        type: "",
        choice: false,
        special: "",
      },
      prompt: true,
      override: false,
    };

    // 90-foot line that is 10 feet wide
    // in a 90-foot cone
    // DDB sometimes breaks the hyphenation as "a 15- foot cone"
    const matchText = text.replace(/[­––−-]/gu, "-").replace(/-+/g, "-").replace(/(\d+)- (feet|foot)\b/gi, "$1-$2");
    // console.warn(matchText);
    // 2024 stat blocks: "each creature in a 90-foot-long, 5-foot-wide Line" (DDB sometimes breaks
    // the hyphenation as "5-foot- wide")
    // 2014 stat blocks: "in a line that is 30 feet long and 5 feet wide", "in a line 15 feet long and 5 feet wide"
    const lineSearch = /(\d+)-foot[- ]long,? (\d+)-foot-? ?wide line|(\d+)-foot line(?: that is (\d+) feet wide)?|line (?:that is )?(\d+) feet long(?:,? and (\d+) feet wide)?|line that is (\d+) feet/i;
    // "a 5-foot-wide line between two of the lair's solid surfaces ... 120 feet of each other"
    const spannedLineSearch = /(\d+)-foot-wide line between\b[^.]*\.?[^.]*?\b(\d+) feet of each other/i;
    const coneSearch = /(\d+)-foot cone/i;
    // "disintegrates a 10-foot cube of it" is how much of an object is destroyed, not an area
    const cubeSearch = /(\d+)-foot cube(?! of it\b)/i;
    // "skeletal arms rise from an area on the ground in a 20-foot square", and a placed square ("A
    // 20-foot square of glowing energy appears centered on that point", "a 30-foot-square area of
    // ground within 120 feet"), never one square of something larger ("Each 5-foot square of this
    // web") or one space ("throws a clay pot into a 5-foot-square space")
    const squareSearch = /\bin an? (\d+)-foot square\b|\ban? (\d+)-foot[- ]square(?: area)?\b(?! space\b)(?=[^.]*\b(?:centered on|within \d+ feet|can see)\b)/i;
    const sphereSearch = /(\d+)-foot-radius sphere/i;
    // "A 30-foot-radius, 40-foot-high cylinder", "a 10-foot radius, 60-foot-high Cylinder", "a
    // 20-foot-high, 10-foot-radius cylinder", "a 10-footradius, 30-foothigh cylinder", and the 2014
    // "a cylinder that is 30 feet tall with a 5-foot radius". An object with that shape ("Each
    // monolith is a 10-foot-radius, 60-foot-high cylinder with AC 19") is not the area, nor are
    // several ("cylinders")
    const cylinderSearch = /(?:(\d+)-foot[- ]?radius,? (?:(\d+)-foot[- ]?(?:high|tall) )?|(\d+)-foot[- ]?(?:high|tall),? (\d+)-foot[- ]?radius )cylinder\b(?! with AC\b)|\bcylinder that is (\d+) feet (?:high|tall) with an? (\d+)-foot[- ]?radius\b/i;
    // "each creature within 10 feet of that point" before any "within 500 feet of it" placement range
    const pointSearch = new RegExp(`\\b(?:each|all|every|any)\\b[^.]{0,60}?${DDBDescriptions.POINT_AREA_EXPRESSION.source}`, "i");
    // "a 5-foot-radius geyser" names no shape; it is shaped by where it is placed
    const unnamedRadiusSearch = /(\d+)-foot-radius (?!sphere|cylinder|emanation|circle|hemispher)[a-z]/i;

    const spannedLineMatch = matchText.match(spannedLineSearch);
    const coneMatch = matchText.match(coneSearch);
    const lineMatch = matchText.match(lineSearch);
    const cubeMatch = matchText.match(cubeSearch);
    const squareMatch = matchText.match(squareSearch);
    const sphereMatch = matchText.match(sphereSearch);
    const cylinderMatch = matchText.match(cylinderSearch);
    const pointMatch = matchText.match(pointSearch);
    const unnamedRadiusMatch = matchText.match(unnamedRadiusSearch);

    const creatureTargetCount = (/(each|one|a|the) creature(?: or object)?/ig).exec(matchText);
    const creatureCountWord = creatureTargetCount?.[1]?.toLowerCase() ?? "";
    const singleCreatureWord = ["one", "a", "the"].includes(creatureCountWord);
    // "the creatures they are grappling" are creatures, but their count is not one
    const pluralCreatures = creatureTargetCount !== null
      && matchText.charAt((creatureTargetCount.index ?? 0) + creatureTargetCount[1].length + " creature".length) === "s";
    let chosenTargets: { count: string; creature: boolean } | null = null;
    let rangeTarget: { creature: boolean; count: string; trigger: boolean; noun: string } | null = null;
    let rangeTargetAt = 0;

    if (spannedLineMatch) {
      target.template.size = spannedLineMatch[2];
      target.template.width = spannedLineMatch[1];
      target.template.units = "ft";
      target.template.type = "line";
    } else if (coneMatch) {
      target.template.size = coneMatch[1];
      target.template.units = "ft";
      target.template.type = "cone";
    } else if (lineMatch) {
      target.template.size = lineMatch[1] ?? lineMatch[3] ?? lineMatch[5] ?? lineMatch[7];
      const width = lineMatch[2] ?? lineMatch[4] ?? lineMatch[6];
      if (width) target.template.width = width;
      target.template.units = "ft";
      target.template.type = "line";
    } else if (cubeMatch) {
      target.template.size = cubeMatch[1];
      target.template.units = "ft";
      target.template.type = "cube";
    } else if (squareMatch) {
      target.template.size = squareMatch[1] ?? squareMatch[2];
      target.template.units = "ft";
      target.template.type = "square";
    } else if (cylinderMatch) {
      target.template.size = cylinderMatch[1] ?? cylinderMatch[4] ?? cylinderMatch[6];
      const height = cylinderMatch[2] ?? cylinderMatch[3] ?? cylinderMatch[5];
      if (height) target.template.height = height;
      target.template.units = "ft";
      target.template.type = "cylinder";
    } else if (sphereMatch) {
      target.template.size = sphereMatch[1];
      target.template.units = "ft";
      target.template.type = "sphere";
    } else if (pointMatch) {
      target.template.size = pointMatch[1];
      target.template.units = "ft";
      target.template.type = "sphere";
    } else if (unnamedRadiusMatch && DDBDescriptions.unnamedRadiusShape(matchText) !== "radius") {
      target.template.size = unnamedRadiusMatch[1];
      target.template.units = "ft";
      target.template.type = DDBDescriptions.unnamedRadiusShape(matchText);
    } else {
      const aoeSizeRegex = /(?<!creatures? (?:it|you) can see |targets? (?:it|you) can see |objects? (?:it|you) can see |one creature |a creature |the creature |that creature )(?:(?:within|in a|fills a|emits a|creates a) |(?<=DC \d{1,2}, ))(\d+)(?: |-)(?:feet|foot|ft|ft\.)(?: |-)(cone|radius|emanation|sphere|line|cube|of it|of an|of the|of you|of yourself)(\w+[. ])?/ig;

      // each creature that isn’t an Undead in a 20-foot Emanation originating from the lich.
      let aoeSizeMatch = aoeSizeRegex.exec(matchText);
      // the distance a seen or other target is chosen within ("a target the kraken can see within
      // 120 feet of it", "another creature within 5 feet of the target") is a range. Only a later
      // named shape ("a point on the ground the willow can see within 60 feet of them. Each creature
      // in a 10-foot sphere centered on that point") or a distance around everyone in its sentence
      // ("All other creatures within 15 feet of the treant") is the feature's area: a later loose
      // distance ("a willing ally within 5 feet of the original target") or light the target sheds
      // ("in a 10-foot radius") is not.
      const namedShapes = ["cone", "radius", "emanation", "sphere", "line", "cube"];
      if (aoeSizeMatch) {
        rangeTarget = DDBMonsterFeature.rangeTargetBefore(matchText.slice(0, aoeSizeMatch.index));
        rangeTargetAt = aoeSizeMatch.index;
      }
      if (rangeTarget) {
        do {
          aoeSizeMatch = aoeSizeRegex.exec(matchText);
        } while (aoeSizeMatch && !DDBMonsterFeature.#isAreaAfterRangeTarget(matchText, aoeSizeMatch, namedShapes));
      }

      // console.warn(`Target generation for ${this.name}`, {
      //   aoeSizeMatch,
      // });

      // A single-target ability (e.g. "one creature ... within 30 feet") must not
      // gain an area template from a loose positional match like "control while
      // within 60 feet of it". Emanations ("each creature within X feet of it")
      // and real named shapes are unaffected.
      // "The vampire targets one humanoid it can see within 30 feet of it", "targets one or two
      // creatures", the 2024 "Saving Throw: DC 13, one Humanoid the ghost can see within 5 feet":
      // chosen targets, so a distance is a range ("one or more" too, with no count). Only a choice
      // made before the distance counts: a later "targets one Arcane Rift" option folded into the
      // same text must not remove an earlier option's real area.
      chosenTargets = DDBMonsterFeature.chosenTargets(aoeSizeMatch ? matchText.slice(0, aoeSizeMatch.index + aoeSizeMatch[0].length) : matchText);
      // a 2014 attack's "reach 5 ft., one target" is a single target too: "the item lands in a space
      // ... within 5 feet of the target" places something, while "creatures within 5 feet of the
      // target take 1 thunder damage", "each enemy within 5 feet of the target" and "all other
      // enemies within" are still a splash area
      const oneTargetAttack = (this.meleeAttack || this.rangedAttack) && (/\bone target\b/i).test(matchText)
        && !(/\b(?:creatures|enemies|foes) (?:\w+ ){0,3}?within\b|\b(?:each|all|every|any) (?:[\w-]+ ){0,3}?(?:creatures?|enem(?:y|ies)|foes?|all(?:y|ies)|targets?)\b[^.,]{0,40}?\bwithin\b/i).test(matchText);
      const singleCreatureTarget = (singleCreatureWord || !!chosenTargets || oneTargetAttack)
        && !(/each creature/i).test(matchText);

      // "each creature within 30 feet that can hear the wail", "Each creature of Baphomet's choice
      // within 120 feet of him", "Each non-undead creature within 20 feet of Valindra": an emanation
      // with no "of it" the area reader needs
      const eachWithinMatch = aoeSizeMatch
        ? null
        : (/\beach (?:other |non-[\w-]+ )?creature\b[^.]{0,60}?\bwithin (\d+) (?:feet|ft)\b(?! of [^.,]{0,40}?\bpoints?\b)/i).exec(matchText);

      if (aoeSizeMatch) {
        // the named shape, not the word after it ("a 100-foot Emanation originating from the
        // titan" once read "originating"); an emanation is a radius on the monster
        const shapes = ["cone", "radius", "sphere", "line", "cube", "emanation"];
        // the word after wins when it is a shape too: "a 10-foot radius Sphere"
        // "a 10-foot radius Sphere around the sea lindwurm" follows the monster, so it stays a radius
        const after = (/^\s*(sphere|cube|cone|line)\b(?! (?:around|surrounding|centered on (?:it|itself|him|her|them|the (?!point)\w+)))/i)
          .exec(matchText.slice(aoeSizeMatch.index + aoeSizeMatch[0].length))?.[1];
        // after "of the" the word is a name ("within 5 feet of the cube"), never a shape
        const nameAfter = (/^of\b/i).test(aoeSizeMatch[2] ?? "");
        const named = [nameAfter ? undefined : after, nameAfter ? undefined : aoeSizeMatch[3], aoeSizeMatch[2]].map((word) => word?.trim().toLowerCase() ?? "")
          .find((word) => shapes.includes(word));
        const type = named === "emanation" ? "radius" : named ?? "radius";
        // an emanation on a single-target ability is the target's aura ("one creature ... Other
        // creatures have the Poisoned condition while in a 5-foot Emanation originating from the
        // coated target"), not the ability's area
        const realShape = !!named && (named !== "emanation" || creatureCountWord !== "one");
        if (mutateRange && aoeSizeMatch[2] && aoeSizeMatch[2].trim() === "of you") {
          this.actionData.range.units = "self";
        }
        if (realShape || !singleCreatureTarget) {
          target.template.type = realShape ? type as TTemplate : "radius";
          target.template.size = aoeSizeMatch[1] ?? "";
          target.template.units = "ft";
        }
      } else if (eachWithinMatch) {
        target.template.type = "radius";
        target.template.size = eachWithinMatch[1];
        target.template.units = "ft";
      }
    }

    // "targets up to three creatures ... then regains 30 hit points": the heal is its own self activity
    const affectedRangeTarget = rangeTarget?.creature
      && (!rangeTarget.trigger || DDBMonsterFeature.triggerCreatureBenefits(matchText.slice(rangeTargetAt), rangeTarget.noun))
      ? rangeTarget
      : null;
    if (target.template.type === "" && this.healingAction && !chosenTargets?.creature && !affectedRangeTarget) {
      target.affects.type = "self";
    }

    const targetsCreature = this._targetsCreature();
    if (targetsCreature || creatureTargetCount) {
      target.affects.count = singleCreatureWord && !pluralCreatures ? "1" : "";
      target.affects.type = creatureTargetCount && creatureTargetCount[2] ? "creatureOrObject" : "creature";
    }

    if (chosenTargets && target.template.type === "") {
      if (chosenTargets.count) target.affects.count = chosenTargets.count;
      if (chosenTargets.creature && target.affects.type === "") target.affects.type = "creature";
    } else if (affectedRangeTarget && target.template.type === "" && target.affects.type === ""
      && !this.meleeAttack && !this.rangedAttack) {
      // "One ally the nexus can see within 30 feet of them ... regains 27 (5d10) hit points"; an
      // attack's target is its own, whatever creature a rider picks
      target.affects.type = "creature";
      if (affectedRangeTarget.count) target.affects.count = affectedRangeTarget.count;
    }

    // "each enemy in a 500-foot Emanation": an area that reaches only the monster's foes. Text that
    // also names creatures ("each creature ... and each enemy") is left as creatures
    if (["", "creature"].includes(target.affects.type ?? "") && target.template.type !== ""
      && (/\b(?:each|every|all|any) (?:other )?enem(?:y|ies)\b/i).test(matchText)
      && !(/\b(?:each|every|all|any) (?:other )?creatures?\b/i).test(matchText)) {
      target.affects.type = "enemy";
    }

    if (target.affects.type === "" && this.meleeAttack) {
      // a 2014 stat block's "one target" is a creature or an object
      target.affects.type = (/\bone target\b/i).test(text) ? "creatureOrObject" : "creature";
      target.affects.count = "1";
    }

    return target;
  }

  #getHiddenDescription() {
    const nameChoice = utils.getSetting<string>("munching-policy-hide-description-choice");
    const hideItemName = utils.getSetting<boolean>("munching-policy-hide-item-name");
    let actorDescriptor = `[[lookup @name]]`;

    if (nameChoice === "TYPE") {
      actorDescriptor = `[[lookup @details.type.config.label]]`;
    } else if (nameChoice === "MONSTER") {
      actorDescriptor = "Monster";
    } else if (nameChoice === "NPC") {
      actorDescriptor = "NPC";
    }

    let description = `<section class="secret">\n${this.html}`;
    if (this.activityType === "attack" && !this.spellAttack) {
      const featureName = hideItemName ? "" : ` with its [[lookup @item.name]]`;
      description += `\n</section>\nThe ${actorDescriptor} attacks${featureName}.`;
    } else if (this.spellAttack || this.isSpellSave) {
      const featureName = hideItemName ? "a spell" : "[[lookup @item.name]]";
      description += `\n</section>\nThe ${actorDescriptor} casts ${featureName}.`;
    } else if (this.activityType === "save") {
      const featureName = hideItemName ? "a feature" : "[[lookup @item.name]]";
      description += `\n</section>\nThe ${actorDescriptor} uses ${featureName} and a save is required.`;
    } else {
      description += `\n</section>\nThe ${actorDescriptor} uses ${hideItemName ? "a feature" : "[[lookup @item.name]]"}.`;
    }
    return description;
  }


  #processMultiAttack(description: string) {
    if (this.is2014) return description;

    const actionNames = new Set<string>();
    const extractActions = ((str: string) => {
      return str
        .replace("many Bite", "Bite")
        .replace("if available", "")
        .replace("attacks. It can replace one attack with a ", ",")
        .replace(". It can replace one attack with a use of", ",")
        .replaceAll("and one with its", "")
        .replaceAll("one with its", "")
        .replace("attack and one ", ",")
        .replace("attack, one ", ",")
        .replace("attack, two ", ",")
        .replace("attack, and one ", ",")
        .replace("attacks, and one ", ",")
        .replace("attacks and one ", ",")
        .replace("attack and two ", ",")
        .replace("attacks or two ", ",")
        .replace("attack and three other ", ",")
        .replace("attack and three ", ",")
        .replace("attacks or four ", ",")
        .replace("attacks or five ", ",")
        .replaceAll(", or ", ",")
        .replaceAll(" or ", ",")
        .split(",")
        .map((s) => s.trim());
    });

    const handleReplaceNames = ((str: string) => {
      const replaceNames = extractActions(str);
      // console.warn("Replace names", replaceNames);
      for (const name of replaceNames) {
        const listNameRegex = /\(\w\) (.*)/i;
        const listNameMatch = listNameRegex.exec(name);

        if (listNameMatch) {
          const listName = listNameMatch[1];

          if (listName.includes("Spellcasting")) actionNames.add("Spellcasting");
          else actionNames.add(listName.split("(")[0].trim());
        } else if (name.includes("Spellcasting")) {
          actionNames.add("Spellcasting");
        } else {
          actionNames.add(name.trim());
        }
      }
    });

    const orMakesRegex = /The (?:.*) makes (\w+) (?<attackNames>.*) attack, or it makes (\w+) (?<replaceName>.*?) attacks/i;
    const orMakesMatch = orMakesRegex.exec(this.strippedHtml);

    const multRegex = /The (?:.*) makes (\w+) attacks, using (?<attackNames>.*:?)( in any combination(?:, and( it)? uses (?<attackNames2>.*)\.)?)/i;
    const multiMatch = multRegex.exec(this.strippedHtml);
    const basicMARegex = /The (?:.*) makes (\w+) (?<attackNames>.*:?) attacks?(?:(?: and uses|, and it can use) (?<attackNames2>.*))\./i;
    const basicMAMatch = basicMARegex.exec(this.strippedHtml);

    const simpleMARegex = /The (?:.*) makes (\w+) attacks: (?<attackNames>.*:?)\./i;
    const simpleMAMatch = simpleMARegex.exec(this.strippedHtml);

    const makesAttRegex = /The (?:.*) makes (\w+) (?<attackNames>.*?) attacks(, or it makes three (?<attackNames2>.*) attacks| and| as| or uses (?<attackNames3>.*?)(?:\.| (twice|three))|, using (?<attackNames4>.*?) in any combination|\.)/i;
    const makesAttMatch = makesAttRegex.exec(this.strippedHtml);

    const fallbackMakesOrRegex = /The (?:.*) makes (\w+) (?<attackNames>.*?) attack, and it uses (?<attackNames2>.*?)\./i;
    const fallbackMakesOrMatch = fallbackMakesOrRegex.exec(this.strippedHtml);

    const superFallbackRegex = /The (?:.*) makes (\w+) (?<attackNames>.*:?) attacks?/i;
    const superFallbackMatch = superFallbackRegex.exec(this.strippedHtml);

    const match = orMakesMatch
      ?? multiMatch
      ?? basicMAMatch
      ?? simpleMAMatch
      ?? makesAttMatch
      ?? fallbackMakesOrMatch
      ?? superFallbackMatch;

    const matchedGroups = match?.groups;
    if (matchedGroups) {
      const attackNames: string[] = [];
      if (matchedGroups.attackNames) attackNames.push(matchedGroups.attackNames);
      if (matchedGroups.attackNames2) attackNames.push(matchedGroups.attackNames2);
      if (matchedGroups.attackNames3) attackNames.push(matchedGroups.attackNames3);
      if (matchedGroups.attackNames4) attackNames.push(matchedGroups.attackNames4);
      if (matchedGroups.replaceName) attackNames.push(matchedGroups.replaceName);
      for (const attackNameString of attackNames) {
        handleReplaceNames(attackNameString);
      }
    }

    const replaceRegex = /It can replace (?:\w+|the (?:\w+)) attacks? with a use of (?<replaceName>.*?)\./i;
    const replaceRegex2 = /It can replace (?:\w+|the (?:\w+)) attacks? with a (?<replaceName>.*?) attack\./i;
    const replaceMatch = replaceRegex.exec(this.strippedHtml) ?? replaceRegex2.exec(this.strippedHtml);
    if (replaceMatch?.groups) {
      handleReplaceNames(replaceMatch.groups.replaceName);
    }

    const andRegex = /The (?:.*) can use its (?<attackNames>.*) and makes/i;
    const andMatch = andRegex.exec(this.strippedHtml);
    if (andMatch?.groups) {
      handleReplaceNames(andMatch.groups.attackNames);
    }

    const andCanRegex = /(?:and can use|It also uses|and it uses|and it can use) (?<attackNames>.*)\./i;
    const andCanMatch = andCanRegex.exec(this.strippedHtml);
    if (andCanMatch?.groups) {
      handleReplaceNames(andCanMatch.groups.attackNames);
    }

    const ifItUsedRegex = /if it used (?<attackNames>.*) this turn/i;
    const ifItUsedMatch = ifItUsedRegex.exec(this.strippedHtml);
    if (ifItUsedMatch?.groups) {
      handleReplaceNames(ifItUsedMatch.groups.attackNames);
    }

    const usesRegex = /The (?:.*) uses (?<attackNames>.*?)(?:\.| twice| three| four| five)/i;
    const usesMatch = usesRegex.exec(this.strippedHtml);
    if (usesMatch?.groups) {
      handleReplaceNames(usesMatch.groups.attackNames);
    }

    if (CONFIG.DDBI.DEV.multiattackNotes) {
      if (actionNames.size === 0) {
        const noMultiattack = CONFIG.DDBI.NO_MULTIATTACK ?? [];
        const noMultiattackDetails = CONFIG.DDBI.NO_MULTIATTACK_DETAILS ?? [];
        CONFIG.DDBI.NO_MULTIATTACK = noMultiattack;
        CONFIG.DDBI.NO_MULTIATTACK_DETAILS = noMultiattackDetails;
        noMultiattack.push(this.strippedHtml);
        noMultiattackDetails.push({ actionNames, name: this.ddbMonster.name, html: this.strippedHtml, match, is2014: this.is2014 });
      } else {
        const multiattackMatches = CONFIG.DDBI.MULTIATTACK_MATCHES ?? [];
        const multiattackMatchesDetails = CONFIG.DDBI.MULTIATTACK_MATCHES_DETAILS ?? [];
        CONFIG.DDBI.MULTIATTACK_MATCHES = multiattackMatches;
        CONFIG.DDBI.MULTIATTACK_MATCHES_DETAILS = multiattackMatchesDetails;
        multiattackMatches.push(actionNames);
        multiattackMatchesDetails.push({ actionNames, name: this.ddbMonster.name, html: this.strippedHtml, match, is2014: this.is2014 });

      }
    }


    // console.warn(`${this.ddbMonster.name}`,{
    //   orMakesMatch,
    //   basicMAMatch,
    //   multiMatch,
    //   simpleMAMatch,
    //   makesAttMatch,
    //   fallbackMakesOrMatch,
    //   match,
    //   strippedHtml: this.strippedHtml,
    //   is2014: this.is2014,
    //   this: this,
    //   actionNames,
    // });

    for (const actionName of actionNames) {
      description = description.replaceAll(actionName, `[[/item ${actionName}]]`);
    }
    return description;
  }

  async #generateDescription() {
    this.html = this.html.replace(/<strong> \.<\/strong>/, "").trim().replaceAll("<strong></strong>", "").replaceAll("<em></em>", "");
    let description = this.hideDescription ? this.#getHiddenDescription() : `${this.html}`;
    description = description.replaceAll("<em><strong></strong></em>", "");
    if (this.originalName === "Multiattack") {
      description = this.#processMultiAttack(description);
    }
    description = await DDBReferenceLinker.parseMonsterDescription({
      text: description,
      document: this.data,
      actor: this.ddbMonster.npc,
    });

    this.data.system.description.value = await DDBTable.generateTable({
      parentName: this.ddbMonster.npc.name,
      html: description,
      updateExisting: this.updateExisting,
      sourceBook: this.data.system?.source?.book ?? this.ddbMonster.npc.system?.source?.book,
      notifier: this.notifier,
    });
    await this._linkActivityDescriptions();
    this.data.system.description.value = `<div class="ddb">
${this.data.system.description.value}
</div>`;


  }

  /**
   * Enrichers that split a feature into per-activity chunks (e.g. Eye Rays, and anything else
   * that carves the description up) set those chunks as raw DDB html. Give them the same
   * reference linking the feature description gets - DDB anchors, damage and attack rolls,
   * tags - so a ray's card reads like the feature does.
   * Tables are deliberately not generated per activity: the journal they create belongs to the feature.
   */
  async _linkActivityDescriptions(): Promise<void> {
    for (const activity of Object.values(this.data.system.activities ?? {})) {
      const text = activity.description?.value;
      if (!text?.trim()) continue;
      activity.description!.value = await DDBReferenceLinker.parseMonsterDescription({
        text,
        document: this.data,
        actor: this.ddbMonster.npc,
        linkActivity: false,
      });
    }
  }

  #buildAction() {
    // a mythic action is a legendary action option, so its "(Costs N Actions)" spends that pool
    // rather than item uses the feature does not have
    if (this.type === "mythic") {
      this.actionData.consumptionTargets.push({
        type: "attribute",
        target: "resources.legact.value",
        value: this.actionData.activation.value ?? 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
    }
    if (Number.isInteger(parseInt(String(this.actionData.activation.value)))) {
      this.actionData.consumptionValue = this.actionData.activation.value ?? null;
    } else {
      this.actionData.activation.value = 1;
    }

    if (this.templateType === "weapon") {
      this.weaponData.system.damage = this.actionData.damage;
    }

    if ("proficient" in this.data.system) {
      this.data.system.proficient = this.actionData.proficient;
    }

    if (this.templateType === "weapon" && (this.weaponAttack || this.spellAttack)) {
      this.weaponData.system.equipped = true;
    }

    if (this.spellAttack) {
      // if (!this.meleeAttack && !this.rangedAttack) {
      //   this.activityType = "save";
      // }
      // if (this.templateType === "feat") {
      //   this.data.system.equipped = true;
      // }
      foundry.utils.setProperty(this.data, "flags.midiProperties.magicdam", true);
      foundry.utils.setProperty(this.data, "flags.midiProperties.magiceffect", true);
      this.actionData.properties.mgc = true;
    }

    if (this.templateType === "weapon") {
      this.#applyWeaponDamage();
    }
    this.data.system.uses = this.actionData.uses;

    for (const [key, value] of Object.entries(this.actionData.properties) as [(TWeaponProperties | TFeatProperties), boolean][]) {
      if (value) (this.data.system.properties as (TWeaponProperties | TFeatProperties)[]).push(key);
    }

    this.#applyTitleUses();

    return this.data;
  }

  #buildLair() {
    this.actionData.activation.type = "lair";
    if (this.data.name.trim() === "Lair Actions") {
      this.actionData.activation.value = 1;
    } else if (this.data.name.trim() === "Regional Effects") {
      this.actionData.activation.type = "none";
    }
    return this.data;
  }

  #buildLegendary() {
    if (this.isBlockSummary) {
      this.activityType = "none";
      this.actionData.activation.type = "none";
      return;
    }

    this.actionData.activation.type = "legendary";

    this.actionData.consumptionTargets.push({
      type: "attribute",
      target: "resources.legact.value",
      value: this.actionData.activation.value ?? 1,
      scaling: {
        mode: "",
        formula: "",
      },
    });

    if (Number.isInteger(parseInt(String(this.actionData.activation.value)))) {
      this.actionData.consumptionValue = this.actionData.activation.value ?? null;
    } else {
      // this.data.system.activation.cost = 1;
      this.actionData.activation.value = 1;
    }

    // only attempt to update these if we don't parse an action
    // most legendary actions are just do x thing, where thing is an existing action
    // these have been copied from the existing actions so we don't change
    if (!this.actionCopy) {
      this.data.system.uses = this.actionData.uses;
      if (this.templateType === "weapon") {
        this.#applyWeaponDamage();
      }
    } else {
      const legendaryIds = DDBMonsterFeature.legendaryCopyActivityIds(this.data.system.activities);
      for (const id of Object.keys(this.data.system.activities)) {
        const activity = this.data.system.activities[id];
        if (!legendaryIds.has(id)) continue;
        // A copied attack keeps its eligibility condition when it becomes legendary.
        activity.activation = {
          ...foundry.utils.deepClone(this.actionData.activation),
          condition: activity.activation?.condition || this.actionData.activation.condition,
        };
        if (activity.consumption) activity.consumption.targets = this.actionData.consumptionTargets;
      }
    }

  }

  /**
   * The activities of an action copied as a legendary action that take that legendary action. A
   * copied attack's own saves and escape checks follow the hit, so only the attacks (the hit and its
   * alternatives) do; without an attack, everything but the target's escape check does. Damage on
   * the target's later turns stays on that turn, and a roll that only follows the option's outcome
   * (a special activation beside one that is not, such as the monster's own damage for ending the move
   * inside an object) stays special. The rest keep the action's own activation, as dnd5e spends a
   * legendary action for any legendary activation without a consumption target.
   */
  static legendaryCopyActivityIds(activities: Record<string, I5eActivity>): Set<string> {
    const timed = Object.entries(activities)
      .filter(([, activity]) => !["turnStart", "turnEnd"].includes(activity.activation?.type ?? ""));
    const unconditional = timed.filter(([, activity]) => activity.activation?.type !== "special");
    const entries = unconditional.length > 0 ? unconditional : timed;
    const hasAttack = entries.some(([, activity]) => activity.type === "attack");
    return new Set(entries
      .filter(([, activity]) => hasAttack
        ? activity.type === "attack"
        : !(activity.type === "check" && activity.name === "Escape Check"))
      .map(([id]) => id));
  }

  /**
   * "(3/Day)", "(1/day)", "(2/Short Rest)" and "(Recharges after a Short or Long Rest)" (or "on a") in the title
   * are the feature's uses when the text names none. Written to the action data as well, because the
   * special-with-no-uses activity gate reads that, not the item.
   */
  #applyTitleUses() {
    if (!(/\/day|\d\/(?:(?:short|long)(?: or long)? )?rest\b|recharges? (?:after|on)\b/i).test(`${this.name} ${this.fullName} ${this.titleHTML ?? ""}`)) return;
    this.actionData.uses = this.getUses(true);
    this.data.system.uses = this.actionData.uses;
  }

  #buildSpecial() {
    if (Number.isInteger(parseInt(String(this.actionData.activation.value)))) {
      this.actionData.consumptionValue = this.actionData.activation.value ?? null;
    } else {
      this.actionData.activation.value = 1;
    }

    this.data.system.uses = this.actionData.uses;
    this.#applyTitleUses();

    if (this.templateType === "weapon") {
      this.#applyWeaponDamage();
    }

    // legendary resistance check
    if (this.isLegendaryResistance) {
      this.actionData.activation.type = "special";
      this.actionData.activation.value = null;
      this.actionData.activation.condition = "Fails a saving throw";
      this.actionData.consumptionTargets.push({
        type: "attribute",
        target: "resources.legres.value",
        value: 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
      this.data.system.uses = {
        max: null,
        spent: null,
      };
    }

    // if this special action has nothing to do, then we remove the activation type
    // if (this.activityType === null
    //   && (this.data.system.uses.max === null || this.data.system.uses.max === 0)
    //   // TODO: ensure this is now correct
    //   && this.data.system.uses.recovery.length === 0
    // ) {
    //   this.actionData.activation = {
    //     value: null,
    //     type: "",
    //     condition: "",
    //   };
    // }
  }

  /**
   * The "Villain Actions" or "Legendary Actions" item that carries the whole block's text. Each
   * option ("Action 1: ...", "Terrorize") is also its own item with its own activities, so this one
   * is a description only: activities and effects built from the combined text repeated the
   * per-option ones, and where an option asks for two saves kept only the first.
   */
  get isBlockSummary(): boolean {
    return (this.type === "villain" && this.name === "Villain Actions")
      || (this.type === "legendary" && this.name === "Legendary Actions");
  }

  /**
   * "She can take each action once during an encounter after an enemy's turn": the rule sits in
   * the block's preamble, which only the summary item carries.
   */
  get #villainActionOncePerEncounter(): boolean {
    const block = utils.stripHtml(this.ddbMonster.featureFactory.html.villain);
    return (/\beach action once during an encounter\b/i).test(block);
  }

  #buildVillain() {
    if (this.isBlockSummary) {
      this.activityType = "none";
      this.actionData.activation.type = "none";
      return;
    }
    // dnd5e recovers "initiative" uses when initiative is rolled, so each action is ready again
    // at the start of the next encounter
    this.data.system.uses = this.#villainActionOncePerEncounter
      ? { spent: 0, max: "1", recovery: [{ period: "initiative", type: "recoverAll", formula: undefined }] }
      : {
        spent: 0,
        max: this.actionData.uses.max ? `${this.actionData.uses.max}` : null,
        recovery: [
          { period: "sr", type: "recoverAll", formula: undefined },
        ],
      };

    if (this.templateType === "weapon") {
      this.#applyWeaponDamage();
    }

  }

  #generateActionData() {
    if (this.weaponAttack || this.spellAttack) {
      this.generateWeaponAttackInfo();
    }
    this.generateDamageInfo();

    this.actionData.range = this.getRange();
    this.actionData.activation = this.getActivation();
    this.actionData.save = this.getFeatSave();
    this.actionData.target = this.getTarget();
    this.actionData.uses = this.getUses();
  }

  /**
   * The damage the feature's own save names: its first section's on a multi-mode feature (or a
   * lair's one save option's, as River's Fury's cold is no part of Phantasmal Mist), or, for
   * text that describes several different saves with no labelled sections, the damage its own
   * sentences name. Null when neither applies. Without it the save falls back to every damage
   * figure in the feature, which then belongs to the other saves: Zaratan's concentration save
   * would deal the rubble's 5d6, and a save before an "At the end of the next turn" landing save
   * would deal the landing's damage, as the save parts are read from after that boundary.
   */
  get #ownSaveDamage(): I5eDamagePart[] | null {
    // the primary of a multi-mode feature IS its first section, as its siblings are theirs; the
    // feature's save parts run on through every later section's damage
    const first = this.multiSaveSections[0]?.slice ?? this.#lairLoneSave;
    if (first && this.isSave && !this.isAttack) return DDBDescriptions.parseDamageParts(first.section).parts;
    if (!this.descriptionSave) return null;
    if (this.multiSaveSections.length > 0) return null;
    const html = this.#saveHtml;
    // a swallower's own roll to keep its meal down is no save of the target's
    const plain = DDBDescriptions.plainText(DDBDescriptions.stripTables(html));
    const saves = DDBDescriptions.parseSaves(DDBDescriptions.stripTables(html))
      .filter((save) => !DDBDescriptions.isSwallowerRollAt(plain, save.index));
    if (new Set(saves.map((save) => DDBDescriptions.saveKey(save))).size < 2) return null;
    const text = DDBDescriptions.saveDamageTexts(html).get(DDBDescriptions.saveKey(this.descriptionSave));
    return text === undefined ? null : DDBDescriptions.saveOwnDamageParts(this.#withoutLaterRolls(text));
  }

  /**
   * A save's own sentences can carry the later-turn rolls the Ongoing Damage activity makes
   * ("and it takes 28 (8d6) acid damage and 28 (8d6) force damage at the start of each of its
   * turns"), which the failure must not roll as well.
   */
  #withoutLaterRolls(text: string): string {
    if ((this.ddbMonsterDamage?.recurringParts.length ?? 0) === 0) return text;
    const matches = [...text.matchAll(new RegExp(DDBMonsterDamage.DAMAGE_EXPRESSION))] as Parameters<typeof DDBMonsterDamage.laterRolls>[1];
    const later = DDBMonsterDamage.laterRolls(text, matches)
      .sort((a, b) => (b.index ?? 0) - (a.index ?? 0));
    let result = text;
    for (const dmg of later) {
      const index = dmg.index ?? 0;
      result = `${result.slice(0, index)}${result.slice(index + dmg[0].length)}`;
    }
    return result;
  }

  /**
   * "the target takes an extra 7 (2d6) slashing damage. If the target is a creature, it must succeed
   * on a DC 13 Strength saving throw or be knocked prone", or the same in one sentence ("takes an
   * extra 18 (4d8) lightning damage, and the target must succeed on ... or be stunned"): the save
   * decides only the condition, so the extra damage the save rolls lands in full on a success too,
   * as the dnd5e SRD Boar's Charge has it. The same holds for damage the save's own sentence deals
   * first ("The target takes 18 (4d8) psychic damage, and it must succeed on a DC 14 Intelligence
   * saving throw or be stunned"). A save that itself deals the extra damage ("must succeed
   * ... or take an extra 3 (1d6)") or that others make keeps "none".
   */
  get #extraDamageIgnoresSave(): boolean {
    const text = this.strippedHtml.replace(DDBDescriptions.GLUED_SENTENCE, " ");
    // 2014 "must succeed on a DC N <ability> saving throw or ...", 2024 "<Ability> Saving Throw: DC N,
    // ... Failure: ..." with its failure sentence, which would name any damage the save deals
    const save = (/\bmust (?:succeed on|make) an? DC \d+ \w+ saving throw\b[^.]*|\b\w+ Saving Throw: DC \d+[^.]*(?:\.\s*Failure:[^.]*)?/i).exec(text);
    if (!save || (/\d+d\d+|\bdamage\b/i).test(save[0])) return false;
    // a save made by a group ("each creature that can see the attack ... must succeed") is not the
    // hit target's, so the extra damage is not what it rolls
    const lead = text.slice(0, save.index);
    const leadSentence = lead.slice(lead.lastIndexOf(".") + 1);
    if ((/\beach\b/i).test(leadSentence)) return false;
    // "The target takes 18 (4d8) psychic damage, and it must succeed ... or be stunned": damage
    // that the sentence deals before its save, with no failure or success deciding it
    if ((/\btakes (?:\d+ \(\d+d\d+[^)]*\)|\d+d\d+(?:\s*[-+]\s*\d+)?) \w+ damage,? and\b/i).test(leadSentence)
      && !(/\bfail|\bsuccess|\bsucceed|\bif\b/i).test(leadSentence)) return true;
    return (/\b(?:takes?|deals?) an extra \d+ \(\d+d\d+/i).test(lead);
  }

  override _getSaveActivity({ name = null, nameIdPostfix = null }: {
    name?: string | null;
    nameIdPostfix?: string | null;
  }, options = {}) {
    const ownDamage = this.#ownSaveDamage;
    const itemOptions = foundry.utils.mergeObject({
      generateRange: this.templateType !== "weapon",
      includeBaseDamage: false,
      damageParts: ownDamage ?? this.actionData.saveParts,
      // an empty list would fall back to the whole feature's damage
      ...(ownDamage?.length === 0 ? { generateDamage: false } : {}),
      onSave: this.halfDamage ? "half" : this.#extraDamageIgnoresSave ? "full" : "none",
    }, options);

    return super._getSaveActivity({ name, nameIdPostfix }, itemOptions);
  }

  override _getAttackActivity({ name = null, nameIdPostfix = null }: {
    name?: string | null;
    nameIdPostfix?: string | null;
  }, options = {}) {
    const isFlatWeaponDamage = this.templateType === "weapon" && this.actionData.damageParts.length > 0
      ? !this.actionData.damageParts[0].includesDice
      : false;

    const noDamageMods = this.actionData.damageParts.every((p) => !p.damageHasMod);
    const noModWeapon = this.templateType === "weapon" && noDamageMods;

    let parts: I5eDamagePart[] = [];

    if (isFlatWeaponDamage || noModWeapon) {
      // includes no dice, i.e. is flat, we want to ignore the base damage
      parts = this.actionData.damageParts.map((s) => s.part);
    } else if (this.actionData.damageParts.length > 1 && this.templateType === "weapon") {
      parts = this.actionData.damageParts.slice(1).map((s) => DDBMonsterFeature.weaponDamagePart(s));
    } else if (this.templateType === "feat") {
      // e.g. Armanite Hooves
      parts = this.actionData.damageParts.map((s) => s.part);
    }

    // console.warn("activity build", {
    //   isFlatWeaponDamage,
    //   this: this,
    //   noDamageMods,
    //   noModWeapon,
    //   parts,
    //   options,
    //   includeBaseDamage: (this.templateType === "weapon" && !isFlatWeaponDamage) && !noModWeapon,
    // });

    const itemOptions = foundry.utils.mergeObject({
      generateAttack: true,
      generateRange: this.templateType !== "weapon",
      generateDamage: parts.length > 0 || !this.isSave,
      includeBaseDamage: (this.templateType === "weapon" && !isFlatWeaponDamage) && !noModWeapon,
      damageParts: parts,
      // every attack of the hit, its versatile and conditional modes too, rolls the critical extra
      ...(this.ddbMonsterDamage?.criticalDamage ? { criticalDamage: this.ddbMonsterDamage.criticalDamage } : {}),
      // the area a save beside the hit reads ("each creature within 10 feet of the target") is the
      // save's; the attack roll is made against the targets it names
      ...(this.isSave && this.actionData.target?.template?.type
        ? {
          targetOverride: {
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
            affects: { ...DDBMonsterFeature.attackRollTargets(this.strippedHtml ?? ""), choice: false, special: "" },
            prompt: true,
            override: false,
          },
        }
        : {}),
    }, options);

    return super._getAttackActivity({ name, nameIdPostfix }, itemOptions);
  }

  override _getUtilityActivity({ name = null, nameIdPostfix = null } = {}, options = {}) {
    const itemOptions = foundry.utils.mergeObject({
      generateRange: this.templateType !== "weapon",
      includeBaseDamage: this.templateType === "weapon",
    }, options);

    return super._getUtilityActivity({ name, nameIdPostfix }, itemOptions);
  }

  override _getDamageActivity({ name = null, nameIdPostfix = null } = {}, options = {}) {
    const itemOptions = foundry.utils.mergeObject({
      generateRange: this.templateType !== "weapon",
      includeBaseDamage: this.templateType === "weapon",
    }, options);

    return super._getDamageActivity({ name, nameIdPostfix }, itemOptions);
  }

  /**
   * The text a feature's saves and options are read from. A "Lair Actions" block carries its
   * regional effects after a "Regional Effects" heading or bold label (Githzerai Anarch's bold
   * "Regional Effects. " is not even split off as a section); their saves (Yeenoghu's madness,
   * Juiblex's slime) are no lair action, so they stay in the description only.
   */
  get #saveHtml(): string {
    if (this.#saveHtmlCache !== undefined) return this.#saveHtmlCache;
    let html = this.html;
    if (this.type === "lair" && this.name === "Lair Actions") {
      const regional = html.search(/<h[1-6][^>]*>\s*Regional Effects|<(?:strong|b)>\s*Regional Effects/i);
      if (regional > 0) html = html.slice(0, regional);
      html = this.#labelLairOptionList(html);
    }
    this.#saveHtmlCache = html;
    return html;
  }

  #saveHtmlCache: string | undefined;

  /** The option names `#labelLairOptionList` made up, which say less than a spell's own name. */
  #syntheticLairLabels = new Set<string>();

  /** Words naming an unlabelled lair option, tried after the zone words in `LAIR_LABEL_WORDS`. */
  static LAIR_OPTION_WORDS: [RegExp, string][] = [
    [/\btremors?\b|\bquakes?\b|\bshakes?\b|\btrembles?\b/i, "Tremor"],
    [/\bceiling collapses\b|\bavalanche\b|\bcrumble\b/i, "Collapse"],
    [/\blightning\b/i, "Lightning"],
    [/\bthunderclap\b|\bthunder\b/i, "Thunderclap"],
    [/\bice shards\b|\brime\b|\bblast of cold\b|\bcold\b/i, "Cold"],
    // "its current space" is no water current
    [/(?<!\b(?:its|their|his|her) )\bcurrent\b/i, "Current"],
    [/\broots?\b|\bvines?\b|\bweeds\b|\bcacti\b|\bcactus\b|\bflowers\b|\bcoral\b/i, "Grasping Growth"],
    [/\beye opens\b|\beye ray\b/i, "Eye Ray"],
    [/\bspikes?\b/i, "Spikes"],
    [/\bmud\b/i, "Mud"],
    [/\bblood\b/i, "Blood"],
    [/\bsnakes?\b/i, "Snakes"],
    [/\bdebris\b/i, "Debris"],
    [/\bmirrors?\b/i, "Mirrors"],
    [/\bshriek\b|\bscream/i, "Shriek"],
    [/\btendrils\b/i, "Tendrils"],
    [/\bspell slot\b/i, "Spell Slot"],
    [/\btethers?\b/i, "Tether"],
    [/\bspirits?\b/i, "Spirits"],
    [/\bdoors?\b|\bdoorway\b|\bwindows\b|\bentryway\b/i, "Doors"],
    // "before the end of its next turn ... in that time" is no time magic
    [/(?<!\bin that )\btime\b|\binitiative\b(?= \w+ reroll)|\breroll initiative\b/i, "Time"],
    [/\bduplicates?\b|\bsimulacrum\b|\bphantasmal\b|\billusory\b|\bmajor image\b/i, "Illusion"],
    [/\bteleports?\b|\bplane of existence\b|\bbanished\b/i, "Teleport"],
    [/\bsunlight\b|\bstarlight\b|\bbrilliant light\b/i, "Light"],
    [/\bwave of\b|\bwave\b/i, "Wave"],
  ];

  /**
   * The name of a lair option that carries no label: the first word of `LAIR_LABEL_WORDS` (shared
   * with the zones the LairActions enricher places) or `LAIR_OPTION_WORDS` its opening sentence
   * uses, then the rest of its text, else its place in the list. The opening sentence says what
   * the option is ("A strong wind blows around the dragon"); a later one can mention anything
   * ("Gases and vapors are dispersed").
   */
  static lairOptionLabel(text: string, index: number): string {
    const words = [...LAIR_LABEL_WORDS, ...DDBMonsterFeature.LAIR_OPTION_WORDS];
    const opening = text.split(/(?<=[.!?])\s+/)[0];
    const word = words.find(([pattern]) => pattern.test(opening)) ?? words.find(([pattern]) => pattern.test(text));
    return word ? word[1] : `Lair Action ${index + 1}`;
  }

  /**
   * Name the options of a lair block written as a bare list (most 2014 printings), so the option
   * readers see one section per option as they do for a block with bold labels. Without this the
   * list is one flat text: the saves are split only by ability and DC, so the red dragons' magma
   * geyser and tremor (both DC 15 Dexterity) were one save. Only the first list after the lair
   * actions' own intro is read, and the text ends with it: a second list is something else
   * (Demilich's tomb). The item's description is untouched; this text is only parsed.
   */
  #labelLairOptionList(html: string): string {
    // a block whose options are bold paragraphs may hold a list inside one of them
    const paragraphLabels = [...html.matchAll(/<p\b[^>]*>\s*(?:<(?:em|i)\b[^>]*>\s*)?<(?:strong|b)\b[^>]*>([^<]*)/gi)]
      .filter((match) => !(/lair actions|regional effects/i).test(match[1]));
    if (paragraphLabels.length >= 2) return html;
    const intro = html.search(/Lair Actions/i);
    const listStart = html.slice(Math.max(intro, 0)).search(/<ul\b/i);
    if (intro < 0 || listStart < 0) return html;
    const start = intro + listStart;
    const end = html.indexOf("</ul>", start);
    if (end < 0) return html;
    const list = html.slice(start, end);
    const items = [...list.matchAll(/(<li\b[^>]*>)([\s\S]*?)<\/li>/gi)];
    const labelled = (/^\s*(?:<(?:em|i)\b[^>]*>\s*)?<(?:strong|b)\b/i);
    if (items.length < 2 || items.some((item) => labelled.test(item[2]))) return html;
    const names: string[] = [];
    const labelledList = list.replace(/(<li\b[^>]*>)([\s\S]*?)(?=<\/li>)/gi, (_match, open: string, body: string) => {
      let name = DDBMonsterFeature.lairOptionLabel(stripBlock(body), names.length);
      // two options of one lair can share a word
      if (names.includes(name)) name = `${name} ${names.length + 1}`;
      names.push(name);
      this.#syntheticLairLabels.add(name);
      return `${open}<strong>${name}.</strong> ${body}`;
    });
    return `${html.slice(0, start)}${labelledList}</ul>`;
  }

  /**
   * The labelled sections of this feature's text that each name a save, memoised.
   *
   * A monster feature is normally one roll, but a few describe several: an eye ray table
   * (Mindwitness numbers its rays in italics), a swallow (the save to be swallowed and the save
   * to regurgitate), a monk-style strike offering a choice of rider, and the lair/regional
   * blocks, which DDB ships as one blob covering every lair action.
   */
  get multiSaveSections(): { slice: ISectionSlice; save: IParsedSave }[] {
    this.#multiSaveSectionCache ??= this._saveBearingSections(this.#saveHtml);
    return this.#multiSaveSectionCache;
  }

  /**
   * The activity names of the save sections whose text (stripped, straight apostrophes) passes
   * `test`, for an enricher effect that belongs to some modes only, named as
   * `#generateMultiSaveActivities` names them: the first section is the primary activity on a save
   * feature (unnamed, "", when its label restates the feature's), and an unlabelled section takes
   * its save's fallback name ("Dex Save"). A text with no labelled sections but saves of more than
   * one ability is read per save, from each save's own sentences: the feature's own save is the
   * primary activity (or the "Save" beside an attack) and each other one its fallback name, so a
   * follow-up save ("Each time the target takes damage from this condition, it must succeed on a
   * ... Constitution saving throw") does not take the first save's rider. Empty when the feature
   * has one save or nothing passes.
   */
  saveSectionActivityNames(test: (text: string) => boolean): string[] {
    const sections = this.multiSaveSections;
    if (sections.length === 0) return this.#flatSaveActivityNames(test);
    if (sections.length < 2) return [];
    const primaryIsFirst = this.isSave && !this.isAttack;
    return sections.flatMap(({ slice, save }, index) => {
      if (!test(utils.stripHtml(slice.section).replace(/[’‘]/g, "'"))) return [];
      if (index === 0 && primaryIsFirst) return [this.#primaryActivityName ?? ""];
      return [DDBActivityFactoryMixin.multiSaveActivityName(slice.rawLabel) || DDBActivityFactoryMixin.multiSaveFallbackName(save)];
    });
  }

  /** saveSectionActivityNames for a text without labelled sections, as the flat multi-save path names its saves. */
  #flatSaveActivityNames(test: (text: string) => boolean): string[] {
    // where that path builds nothing, so no name would match an activity
    if (!this.enricher.addAutoAdditionalActivities) return [];
    if ((this.enricher.additionalActivities ?? []).length > 0 && !this.enricher.keepParsedActivities) return [];
    const html = DDBDescriptions.stripTables(this.#saveHtml);
    const plain = DDBDescriptions.plainText(html);
    const parsed = DDBDescriptions.parseSaves(html);
    const saves = parsed.filter((save) => !DDBDescriptions.isSwallowerRollAt(plain, save.index));
    const keys = new Set(saves.map((save) => DDBDescriptions.saveKey(save)));
    if (keys.size < 2) return [];
    const primaryKey = this.descriptionSave ? DDBDescriptions.saveKey(this.descriptionSave) : null;
    const extras = [...keys].filter((key) => key !== primaryKey).length
      + (parsed.some((save) => DDBDescriptions.isSwallowerRollAt(plain, save.index)) ? 1 : 0);
    if (extras > DDBActivityFactoryMixin.MULTI_SAVE_MAX_EXTRAS) return [];
    const primaryName = this.isAttack ? "Save" : this.#primaryActivityName ?? "";
    const texts = DDBDescriptions.saveDamageTexts(html);
    const names = new Set<string>();
    for (const save of saves) {
      const key = DDBDescriptions.saveKey(save);
      if (!test((texts.get(key) ?? "").replace(/[’‘]/g, "'"))) continue;
      names.add(key === primaryKey ? primaryName : DDBActivityFactoryMixin.multiSaveFallbackName(save));
    }
    return [...names];
  }

  /**
   * The healing option of a feature that offers a choice of options, with the save option beside
   * it when it is the only one.
   *
   * Nymph's Gaze offers Concerned Look (a heal), Glare of Nature's Fury and Stunning Stare; the
   * heal read from the whole text was named "Heal", described every option and took the other
   * options' conditions. An option is a labelled section with no save of its own that names a
   * regain. The bold labels under a lair block's headings are tried first, as they are the finer
   * split. Only one such option is read: two would be a list of rules, not a choice.
   */
  get #healOption(): IMonsterHealOption | null {
    if (this.#healOptionCache !== undefined) return this.#healOptionCache;
    this.#healOptionCache = null;
    const source = DDBDescriptions.stripTables(this.html);
    for (const slices of [DDBDescriptions.sections(source, { belowHeadings: true }), DDBDescriptions.sections(source)]) {
      if (slices.length < 2) continue;
      const saving = slices.filter((slice) => DDBDescriptions.parseSaves(slice.section).length > 0);
      // a flat grant given each turn (an aura's "Creatures who start their turn in the aura gain 15
      // temporary hit points") is a lasting effect, not a heal to choose
      const grants = (text: string) => {
        const sentence = DDBMonsterDamage.tempHpSentence(text);
        return sentence !== ""
          && !(DDBMonsterDamage.isFlatTempHp(sentence) && DDBMonsterFeature.FLAT_GRANT_NOT_ONCE.test(sentence));
      };
      const heals = slices.filter((slice) => !saving.includes(slice)
        && (DDBMonsterDamage.REGAIN_EXPRESSION.test(utils.stripHtml(slice.section))
          || grants(utils.stripHtml(slice.section))));
      if (heals.length !== 1) continue;
      this.#healOptionCache = {
        heal: heals[0],
        loneSave: saving.length === 1 ? saving[0] : null,
        intro: utils.stripHtml(source.slice(0, slices[0].start)),
      };
      break;
    }
    return this.#healOptionCache;
  }

  #healOptionCache: IMonsterHealOption | null | undefined = undefined;

  /**
   * Who a healing option heals. "The marsh hydra ... regains" and "Qazyldrath regains" are the
   * monster itself; "The target regains" is whoever the feature targets, read from the text
   * before the options ("directs her gaze at one creature she can see within 30 feet"), as is
   * any other subject; where that text names no target, "the target" is one creature and
   * anything else ("The vessel regains") is named in the target's special field.
   */
  #healOptionTarget(option: IMonsterHealOption): I5eActivityTarget {
    const text = utils.stripHtml(option.heal.section);
    const sentences = text.split(/(?<=[.!?])\s+/);
    const regain = sentences.find((part) => DDBMonsterDamage.REGAIN_EXPRESSION.test(part));
    // "The target gains 19 (3d12) temporary hit points" is read like "The target regains"
    const temporary = regain ? undefined : DDBMonsterDamage.tempHpSentence(text) || undefined;
    const subject = regain
      ? regain.split(/\bregains?\b/i)[0].trim()
      : temporary
        // the grant's own clause: "The target gains 3 temporary hit points and the warden gains"
        ? (DDBMonsterDamage.beforeTempHp(temporary).split(/,|;|\band\b/i).map((part) => part.trim()).filter(Boolean).pop() ?? "")
        : text.split(/\bregains?\b/i)[0].trim();
    const leading = subject.toLowerCase().replace(/^the\s+/, "");
    const target: I5eActivityTarget = {
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
      affects: { count: "", type: "", choice: false, special: "" },
      prompt: true,
      override: false,
    };
    if (leading.startsWith(this.ddbMonster.name.toLowerCase()) || (/^(?:it|she|he|they)\b/).test(leading)) {
      target.affects!.type = "self";
      return target;
    }
    // an area the option names itself up to its heal, ahead of the intro's target: "Each tosculi
    // within 60 feet of the hive queen (including the hive queen) regains 10 (3d6) hp", "in a 30-foot
    // cone. Each creature of Rain's choice in that area regains"; an area after it (Healing
    // Radiance's blinding light) is not the heal's
    const upToHeal = regain ? sentences.slice(0, sentences.indexOf(regain) + 1).join(" ") : text;
    const ownTarget = this.getTarget({ text: upToHeal, mutateRange: false });
    if (ownTarget.template?.type) return ownTarget;
    const introTarget = this.getTarget({ text: option.intro, mutateRange: false });
    if (introTarget.affects?.type && introTarget.affects.type !== "self") return introTarget;
    // "one slain zmey headling the zmey can see within 120 feet of it regains 10 hp"
    if ((/\b(?:target|creature)\b/i).test(subject) || (/^one\b/i).test(subject)) {
      target.affects!.type = "creature";
      target.affects!.count = "1";
    } else {
      target.affects!.special = subject;
    }
    return target;
  }

  /** The one save option the primary describes: beside a healing option, else among a lair's options. */
  get #loneSaveOption(): ISectionSlice | null {
    return this.#healOption?.loneSave ?? this.#lairLoneSave;
  }

  /**
   * The labelled options of a "Lair Actions" block, up to its regional effects, with the names
   * their activities would take. The 2024 "<Monster> Lairs" features and "Regional Effects" list
   * passive effects, and some lair-type features are locations or stat lines, so only a "Lair
   * Actions" block has options. A bold "Regional Effects" opens the passive effects, and a label
   * naming the lair itself is a title rather than an option.
   */
  get #lairOptions(): { slice: ISectionSlice; name: string }[] {
    if (this.#lairOptionsCache) return this.#lairOptionsCache;
    this.#lairOptionsCache = [];
    if (this.type !== "lair" || this.name !== "Lair Actions") return this.#lairOptionsCache;
    const source = DDBDescriptions.stripTables(this.#saveHtml);
    const labelled = DDBDescriptions.sections(source, { belowHeadings: true });
    const slices = labelled.length > 0 ? labelled : DDBDescriptions.sections(source);
    for (const slice of slices) {
      const name = DDBActivityFactoryMixin.multiSaveActivityName(slice.rawLabel);
      if (!name || (/\blair(?:s| actions)?$/i).test(name)) continue;
      this.#lairOptionsCache.push({ slice, name });
    }
    return this.#lairOptionsCache;
  }

  #lairOptionsCache: { slice: ISectionSlice; name: string }[] | undefined;

  /**
   * A lair's only option that names a save, which the primary save describes.
   *
   * With one save among its options a lair block is not multi-mode, so the primary was left
   * unnamed with the whole block for its card and its target: Beguiling Whisper beside Imprisoning
   * Force and Spatial Projection. Only taken when that save is the one the primary rolls; a
   * healing option takes precedence, as it reads the same split.
   */
  get #lairLoneSave(): ISectionSlice | null {
    if (!this.descriptionSave || this.multiSaveSections.length > 0 || this.#healOption) return null;
    const options = this.#lairOptions;
    if (options.length < 2) return null;
    const saving = options.filter(({ slice }) => DDBDescriptions.parseSaves(slice.section).length > 0);
    if (saving.length !== 1) return null;
    const [save] = DDBDescriptions.parseSaves(saving[0].slice.section);
    return DDBDescriptions.saveKey(save) === DDBDescriptions.saveKey(this.descriptionSave) ? saving[0].slice : null;
  }

  /**
   * The name the primary activity takes on a multi-mode feature, or null to leave it unnamed.
   * Only set where the primary IS the first section - an attack describes something else - or
   * the one save option beside a healing option or among a lair's options.
   */
  get #primaryActivityName(): string | null {
    if (this.isLegendaryResistance) return "Expend Use";
    if (!(this.isSave && !this.isAttack)) return null;
    const first = this.multiSaveSections[0]?.slice ?? this.#loneSaveOption;
    if (!first) return null;
    const name = DDBActivityFactoryMixin.multiSaveActivityName(first.rawLabel);
    // a lair block labels its first section with the feature's own name; restating it says nothing
    if (!name || DDBDescriptions.normalizeSectionLabel(name) === DDBDescriptions.normalizeSectionLabel(this.name)) {
      return null;
    }
    return name;
  }

  /**
   * On a multi-mode feature the primary describes the first section (or the one save option
   * beside a healing option or among a lair's options), so it needs that section's text for the
   * same reason its siblings do - otherwise its card shows every mode.
   */
  get #primaryActivityOptions(): IDDBActivityBuild {
    if (!(this.isSave && !this.isAttack)) return {};
    const first = this.multiSaveSections[0]?.slice ?? this.#loneSaveOption;
    if (!first) {
      const flatTarget = this.#flatPrimaryTarget;
      return flatTarget ? { targetOverride: flatTarget } : {};
    }
    return {
      data: { description: { value: first.section } },
      targetOverride: this.#sectionSaveTarget(first.section),
    };
  }

  /**
   * The primary save's own target when the text describes several different saves without
   * labelled sections, read like its siblings' (`flatSaveTarget`). Null keeps the target read
   * from the whole feature: a single save, a save that refers back to that area, or one the
   * scopes cannot place.
   */
  get #flatPrimaryTarget(): I5eActivityTarget | null {
    if (!this.descriptionSave) return null;
    const html = DDBDescriptions.stripTables(this.#saveHtml);
    const saves = DDBDescriptions.parseSaves(html);
    if (new Set(saves.map((save) => DDBDescriptions.saveKey(save))).size < 2) return null;
    const scope = DDBDescriptions.saveScopes(html).get(DDBDescriptions.saveKey(this.descriptionSave));
    return DDBActivityFactoryMixin.flatSaveTarget(scope, (text) => this.#sectionTarget(text));
  }

  /**
   * The target of one mode of a multi-mode feature, read from its own section.
   *
   * Always returns a target: for a monster, "inherit" would mean the target regexed from the
   * whole feature.
   * A section names a save by construction, so a section that names no target defaults to a
   * creature.
   * That also overrides the "self" a healing feature's templateless target defaults to a save mode
   * of a feature that elsewhere heals (Nymph's Gaze, Serpent Surprise) is still rolled by someone else.
   */
  #sectionTarget(section: string): I5eActivityTarget {
    const target = this.getTarget({ text: utils.stripHtml(section).trim(), mutateRange: false });
    if (target.affects && (!target.affects.type || target.affects.type === "self")) target.affects.type = "creature";
    return target;
  }

  /**
   * The target of one mode of a multi-mode feature, read like a flat-text save's
   * (`flatSaveTarget`): the area the save's own sentence names, else the nearest one before it in
   * the section. A section that only says where the effect is placed ("a point within 120 feet")
   * or which creatures it reaches ("each creature within 15 feet of that point") would otherwise
   * read that range as a radius around the monster. A save that refers back to an area its
   * section never sized keeps the target read from the whole section.
   */
  #sectionSaveTarget(section: string): I5eActivityTarget {
    const [save] = DDBDescriptions.parseSaves(section);
    const scope = save ? DDBDescriptions.saveScopes(section).get(DDBDescriptions.saveKey(save)) : undefined;
    return DDBActivityFactoryMixin.flatSaveTarget(scope, (text) => this.#sectionTarget(text))
      ?? this.#sectionTarget(section);
  }

  /**
   * Build one save activity per mode of a feature whose text describes several.
   *
   * `featureBasics` reads only the first save, so on a swallow or an eye ray table everything
   * past it existed only in the description. The first section is skipped only when the primary
   * activity IS that save; where the primary is an attack, every section becomes an extra and
   * the generic "Save" activity is suppressed in favour of the named ones.
   */
  #generateMultiSaveActivities(): void {
    this._multiSaveActivityGeneration({
      text: this.#saveHtml,
      primarySave: this.descriptionSave,
      skipFirstSection: this.isSave && !this.isAttack,
      targetOverrideForSection: (section) => this.#sectionSaveTarget(section),
      flatTargetFor: (text) => this.#sectionTarget(text),
      // a use on the feature: "activityUses" on a mode would point at a pool it does not have
      sectionConsumption: !this.usesOnActivity && !this.enricher.usesOnActivity,
    });
  }

  #addSaveAdditionalActivity() {
    // "Hit: 12 (2d6 + 5) slashing damage ... saving throw or take 5 (2d4) slashing damage at the start
    // of each of its turns": the save's damage follows the hit's, so the damage parser kept it off the
    // hit as a "Save vs" entry, which is this save's damage when its own text yielded none
    const divertedSaveParts = (this.ddbMonsterDamage?.additionalActivities ?? [])
      .filter((activity) => activity.type === "save")
      .flatMap((activity) => activity.options?.damageParts ?? []);
    const saveParts = this.actionData.saveParts.length > 0 ? this.actionData.saveParts : divertedSaveParts;

    this.additionalActivities.push({
      name: "Save",
      type: "save",
      options: {
        generateDamage: saveParts.length > 0,
        damageParts: saveParts,
        includeBaseDamage: false,
        // the save follows a hit with the attack, which has already spent the use
        generateConsumption: false,
      },
    });
  }

  #addHealAdditionalActivities() {
    // Healing that rides on a save or attack is part of that use, which the primary activity has
    // already spent. Where the feature only heals there is no primary, and the heal spends it.
    const ridesOnPrimary = Object.keys(this.data.system.activities ?? {}).length > 0;
    // a flat heal is the parser's custom formula or an enricher's bonus, read alike so a heal of 5 is
    // told from one of 10
    const roll = (part: Partial<I5eDamagePart>) => {
      const types = [...(part.types ?? [])].join();
      if (part.number) return `${part.number}d${part.denomination ?? ""}${String(part.bonus ?? "").replace(/[\s+]/g, "")}:${types}`;
      const flat = part.custom?.enabled ? part.custom.formula : part.bonus;
      return `${String(flat ?? "").replace(/[\s+]/g, "")}:${types}`;
    };
    // an enricher's own heal of the same roll (Valkyries' Mercy) is its reading of the text
    const enricherHeals = new Set((this.enricher.additionalActivities ?? [])
      .filter((extra) => extra.init?.type === "heal")
      .map((extra) => extra.build?.healingPart)
      .map((healing) => (healing && "part" in healing ? healing.part : healing))
      .filter((part): part is I5eDamagePart => !!part)
      .map((part) => roll(part)));
    const option = this.actionData.healingParts.length > 0 ? this.#healOption : null;
    const optionText = option ? utils.stripHtml(option.heal.section) : "";
    const optionPart = option ? DDBMonsterDamage.regainPart(optionText) ?? DDBMonsterDamage.tempHpPart(optionText) : null;
    if (optionPart && enricherHeals.has(roll(optionPart))) return;
    if (option && optionPart) {
      // a healing option is its own choice, so it spends the feature's use like any other option
      const target = this.#healOptionTarget(option);
      this.additionalActivities.push({
        name: DDBActivityFactoryMixin.multiSaveActivityName(option.heal.rawLabel) || "Heal",
        type: "heal",
        options: {
          data: { description: { value: option.heal.section } },
          generateDamage: false,
          includeBaseDamage: false,
          generateHealing: true,
          healingPart: optionPart,
          targetOverride: target,
          // an area around the monster ("Each tosculi within 60 feet of the hive queen") is centred on it
          ...(target.template?.type === "radius" ? { rangeOverride: { value: null, units: "self", special: "" } } : {}),
        },
      } as IAdditionalActivityOutline);
      return;
    }
    const followUp = ridesOnPrimary ? this.#followUpHealActivation ?? this.#conditionalGrantActivation : null;
    const selfTarget = this.#healsItself ? this.#selfTarget : null;
    const chosen = selfTarget ? null : this.#healChosenCreature;
    // a heal already built for the same roll (an enricher's "Temporary Hit Points", a lair
    // option's) is not built twice
    const built = new Set([...enricherHeals, ...Object.values(this.data.system.activities ?? {})
      .filter((activity) => activity.type === "heal")
      .map((activity) => ("healing" in activity && activity.healing ? roll(activity.healing) : ""))]);
    for (const part of this.actionData.healingParts) {
      if (built.has(roll(part.part))) continue;
      const data = {
        name: "Heal",
        type: "heal",
        options: {
          generateDamage: false,
          includeBaseDamage: false,
          generateHealing: true,
          healingPart: part.part,
          ...(ridesOnPrimary ? { generateConsumption: false } : {}),
          ...(followUp ? { activationOverride: followUp } : {}),
          // a heal of the monster itself has no reach, whatever the attack it rides on has
          ...(selfTarget ? { targetOverride: selfTarget, rangeOverride: { value: null, units: "self", special: "" } } : {}),
          // nor does a heal of one chosen creature take the area of the save it follows
          ...(chosen ? { targetOverride: chosen.target, ...(chosen.range ? { rangeOverride: chosen.range } : {}) } : {}),
        },
      } as IAdditionalActivityOutline;
      this.additionalActivities.push(data);
    }
  }

  /** A target block for the monster itself. */
  get #selfTarget(): I5eActivityTarget {
    return {
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
      affects: { count: "", type: "self", choice: false, special: "" },
      prompt: false,
      override: false,
    };
  }

  /**
   * A heal of one creature the monster picks, beside an area it has already hit: "Alustriel or one
   * creature of her choice within 60 feet of her then regains 10 (3d6) hit points", "One ally within
   * 30 feet of the chaplain regains". The heal targets that one creature at the range the sentence
   * gives, never the cone or sphere of the save it follows.
   */
  get #healChosenCreature(): { target: I5eActivityTarget; range: I5eActivityRange | null } | null {
    const sentence = this.strippedHtml.split(/(?<=[.!?])\s+/).find((part) => DDBMonsterDamage.REGAIN_EXPRESSION.test(part));
    if (!sentence) return null;
    // the clause that ends at "regains" names who regains: "if it has at least one creature
    // swallowed, the scion deals ... and regains" is the monster's own heal
    const clause = (sentence.split(/\bregains?\b/i)[0].split(/[,;]|\band\b/i).map((part) => part.trim()).filter(Boolean).at(-1) ?? "")
      .replace(/^(?:additionally|then)\s+/i, "");
    if (!(/^(?:[\w'’-]+(?: [\w'’-]+)? or )?one (?:creature|ally|target)\b/i).test(clause)) return null;
    // "one ally of the priest within 20 feet of the target" is measured from the target, so the
    // activity keeps its own range
    const distance = (/\bwithin (\d+) (?:feet|foot|ft)\b(?! of the target\b)/i).exec(clause)?.[1];
    return {
      target: {
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        affects: { count: "1", type: "creature", choice: false, special: "" },
        prompt: false,
        override: false,
      },
      range: distance ? { value: distance, units: "ft", special: "" } : null,
    };
  }

  /**
   * The lead-in naming who regains a participle heal, for `#subjectIsMonster`: undefined when the
   * sentence has no "..., regaining" or "... and regaining", null when no clause names a subject.
   * "When the spirit reduces a creature to 0 hit points, it consumes ..., regaining 1d10 hit
   * points", "the Veiled Lady can target one corpse ..., draining it of its essence and regaining":
   * the participle's subject is that of the last clause before it with a subject of its own, read
   * from that clause's first words; an opening "When ...", a relative "which ..." and another
   * participle ("draining ...") have none. A coordinated clause with a subject of its own ("slashes
   * its foe and the ally drinks from a vial, regaining") is the ally's, and a possessive lead ("The
   * spirit's allies ..., regaining") names others through the monster.
   */
  static participleHealLead(sentence: string): string | null | undefined {
    const participle = (/(?:,\s*|\s+and\s+)regaining\b/i).exec(sentence);
    if (!participle) return undefined;
    const clauses = sentence.slice(0, participle.index).split(/(?<=,)\s*|\s+and\s+(?=(?:the|a|an|one|each|another)\s)/i)
      .map((clause) => clause.replace(/^(?:and\s+)?(?:then\s+)?/i, ""));
    const subordinate = /^(?:when|whenever|if|as|once|after|while|until|which|who|that|\w+ing)\b/i;
    let main = clauses.length - 1;
    while (main >= 0 && subordinate.test(clauses[main])) main--;
    if (main < 0) return null;
    const words = clauses[main].trim().split(/\s+/);
    const lead = (/^(?:it|he|she|they)$/i).test(words[0]) ? words.slice(0, 1) : words.slice(0, 3);
    if (lead.some((word) => (/['’]s$/i).test(word))) return null;
    return `${clauses.slice(0, main).join(" ")} ${lead.join(" ")}`;
  }

  /**
   * Whether the feature's "regains ... hit points" heals the monster itself: "and the titan regains
   * 15 hit points", "the corpselight regains 7 (2d6) Hit Points", or a pronoun the sentence has
   * already tied to the monster ("If the archon is reduced to 0 hit points, it regains 30"). A
   * subject that offers a choice ("Asteria or another creature") or names others ("the godcaller
   * and up to three allies") is not.
   */
  get #healsItself(): boolean {
    // the text the heal's amount was read from, so the recipient is that heal's
    const text = this.ddbMonsterDamage?.hit ?? this.strippedHtml;
    const sentences = text.split(/(?<=[.!?])\s+/);
    const regain = sentences.find((part) => DDBMonsterDamage.REGAIN_EXPRESSION.test(part));
    // "the brawler gains 13 (3d8) Temporary Hit Points" names its subject as "regains" does
    const temporary = regain ? undefined : DDBMonsterDamage.tempHpSentence(text) || undefined;
    const sentence = regain ?? temporary;
    if (!sentence) return false;
    const lead = regain ? DDBMonsterFeature.participleHealLead(regain) : undefined;
    if (lead !== undefined) return lead !== null && this.#subjectIsMonster(lead);
    const before = regain
      ? sentence.split(/\bregains?\b/i)[0]
      : DDBMonsterDamage.beforeTempHp(sentence);
    // "The gilded devil magically consumes ... It regains 5 hp": a sentence opening on the pronoun
    // carries on from one opening on the monster
    const previous = sentences[sentences.indexOf(sentence) - 1];
    if ((/^\s*(?:it|he|she)\s*$/i).test(before) && previous) {
      return this.#subjectIsMonster(previous.trim().split(/\s+/).slice(0, 3).join(" "));
    }
    return this.#subjectIsMonster(before);
  }

  /**
   * A flat temporary hit point grant given each turn ("that starts its turn in that area gains 5"),
   * each time something happens, or as a choice ("makes a Claw attack or gains 5"): a lasting effect
   * or an option the GM picks, not a heal the feature makes once.
   */
  static FLAT_GRANT_NOT_ONCE = /\bstarts? (?:its|their|each) turn\b|\bat the (?:start|end) of\b|\beach time\b|\(its choice\)|\bor gains?\b/i;

  /**
   * The sentence holding the grant the feature's temporary hit points are read from, or "". It is
   * read from the text the amount came from, so a grant elsewhere in the feature is not checked.
   */
  get #tempHpSentence(): string {
    return DDBMonsterDamage.tempHpSentence(this.ddbMonsterDamage?.hit ?? this.strippedHtml);
  }

  /** Whether a flat temporary hit point grant is the monster's own, once, with no choice. */
  get #flatTempHpIsOwn(): boolean {
    const sentence = this.#tempHpSentence;
    if (!sentence) return false;
    if (DDBMonsterFeature.FLAT_GRANT_NOT_ONCE.test(sentence)) return false;
    return this.#subjectIsMonster(DDBMonsterDamage.beforeTempHp(sentence));
  }

  /**
   * The activation of a flat temporary hit point grant that waits on something the roll it rides on
   * does ("If a structure collapses due to this damage, the swarm gains 10 Temporary Hit Points"):
   * a special activation with the sentence as its condition. Null for an unconditional grant.
   */
  get #conditionalGrantActivation(): I5eActivityActivation | null {
    const sentence = this.#tempHpSentence;
    if (!sentence || !DDBMonsterDamage.isFlatTempHp(sentence)) return null;
    // "Subsequent Failures: ..., and Valindra gains 20 Temporary Hit Points" waits on an outcome the
    // save activity alone does not mark
    if ((/^(?:First|Second|Third|Fourth|Subsequent|Later)\s+(?:Failures?|Success(?:es)?):/).test(sentence)) {
      return { type: "special", value: null, condition: sentence.trim() } as I5eActivityActivation;
    }
    const grant = sentence.replace(/^(?:(?:Failure|Success)(?: or (?:Failure|Success))?:\s*)/i, "").trim();
    // "... at the start of each of the target's turns, it must succeed on a DC 15 Constitution saving
    // throw or suffer one level of exhaustion. The moss then gains 5 temporary hit points": the grant
    // follows a later trigger the sentence before it sets. After a breath's own save ("The dragon then
    // gains 15") it is part of the use.
    if ((/\bthen\s+gains?\b/i).test(grant)) {
      const sentences = (this.ddbMonsterDamage?.hit ?? this.strippedHtml).split(/(?<=[.!?])\s+/);
      const previous = sentences[sentences.indexOf(sentence) - 1]?.trim() ?? "";
      if ((/\bat the (?:start|end) of\b|\bwhenever\b|\beach time\b/i).test(previous)) {
        return { type: "special", value: null, condition: `${previous} ${grant}` } as I5eActivityActivation;
      }
    }
    // "When ..." and "Whenever ..." open a reaction's or trait's own trigger, not the roll's outcome
    if (!(/^If\b/).test(grant)) return null;
    return { type: "special", value: null, condition: grant } as I5eActivityActivation;
  }

  /**
   * Whether the clause ending a sentence's lead-in (the text up to its verb) names the monster as
   * its subject: "and the titan", a pronoun the sentence has already tied to the monster, or a
   * subject shared with the clause before ("the scion deals ... and regains").
   */
  #subjectIsMonster(before: string): boolean {
    const pieces = before.split(/,|;|\band\b/i)
      .map((piece) => piece.trim().toLowerCase().replace(/(?:^|\s+)(?:instead|then|also)$/, "").trim());
    let subject = pieces.pop() ?? "";
    // "the scion deals 10 (3d6) force damage to each swallowed creature and regains 10 hit points":
    // nothing between "and" and "regains", so the clause before names the subject at its start
    const shared = !subject && pieces.length > 0;
    if (shared) subject = pieces.pop() ?? "";
    // a shared subject is a whole clause ("it automatically succeeds on any saving throws required by
    // the spell or effect and regains"), so only its head can name two creatures
    const head2 = shared ? subject.split(/\s+/).slice(0, 2).join(" ") : subject;
    if (!subject || (/\bor\b/).test(head2)) return false;
    const stop = new Set(["the", "of", "and", "young", "adult", "ancient", "elder", "greater", "lesser", "giant", "swarm"]);
    const words = (this.ddbMonster.name ?? "").toLowerCase().split(/[\s,()'’-]+/)
      .filter((word) => word.length > 3 && !stop.has(word));
    const namesMonster = (text: string) => words.some((word) => new RegExp(`\\b${word}\\b`).test(text));
    const bare = subject.replace(/^(?:then\s+)?(?:the\s+)?/, "");
    const lower = before.toLowerCase();
    const pronoun = (/^(?:it|he|she|they)\b/).exec(bare)?.[0];
    // "When two allies of the warden fail a save, they gain 5": "they" are the others named first
    const othersFirst = pronoun === "they"
      && (/\b(?:allies|creatures|targets|others|enemies|foes)\b/).test(lower.slice(0, lower.lastIndexOf("they")));
    if (othersFirst) return false;
    if (shared) {
      if (namesMonster(bare.split(/\s+/).slice(0, 2).join(" "))) return true;
      // "whenever the golem is subjected to acid damage, it takes no damage and instead regains"
      return Boolean(pronoun) && namesMonster(lower.slice(0, lower.lastIndexOf(bare)));
    }
    if (namesMonster(bare) && bare.split(/\s+/).length <= 3) return true;
    // "the swarm gains" (Scrap Demon Swarm), "The giant gains" (Lorwyn Giant): the name's head noun
    // alone, which the stop words keep out of a longer subject
    const head = (this.ddbMonster.name ?? "").split("(")[0].trim().toLowerCase().split(/\s+/).pop();
    // unless "the giant" points back at another one named first ("a frost giant ... the giant gains"),
    // where the monster's own name earlier in the sentence wins ("If the tower giant defeats a giant
    // eagle, the giant gains")
    const headPattern = head?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const otherOne = headPattern
      && new RegExp(`\\b(?:a|an|another|each|one|any)\\s+(?:(?!the\\b)[a-z'’-]+\\s+){0,2}${headPattern}\\b`).test(lower);
    const fullName = (this.ddbMonster.name ?? "").split("(")[0].trim().toLowerCase();
    if (head && (!otherOne || (fullName !== "" && lower.includes(fullName))) && (/^the\s/).test(subject.replace(/^then\s+/, "")) && bare === head) return true;
    return bare === pronoun && namesMonster(lower.slice(0, lower.lastIndexOf(bare)));
  }

  /**
   * dnd5e spends legendary (and mythic) actions by an activity's activation alone, so a heal that
   * follows the option's save ("and the titan regains 15 hit points") would charge the option's
   * cost again. It takes a special activation instead, conditioned on the sentence that grants it.
   */
  get #followUpHealActivation(): I5eActivityActivation | null {
    if (!["legendary", "mythic"].includes(this.actionData.activation.type ?? "")) return null;
    // the regain wins over a grant, as it does for the heal's amount, read from the same text
    const text = this.ddbMonsterDamage?.hit ?? this.strippedHtml;
    const sentence = text.split(/(?<=[.!?])\s+/).find((part) => DDBMonsterDamage.REGAIN_EXPRESSION.test(part))
      ?? DDBMonsterDamage.tempHpSentence(text);
    return { type: "special", value: null, condition: sentence.trim() } as I5eActivityActivation;
  }

  #determineLegendaryActionTypeFallback() {
    // legendary actions are a special case and need an action to be marked as a legendary feature
    if (this.type === "legendary") return "utility";
    // a villain action with nothing to roll still needs an activity to spend its use
    if (this.type === "villain" && !this.isBlockSummary) return "utility";
    return null;
  }

  /**
   * Every printing of the trait, with or without a "(3/Day, or 4/Day in Lair)" style suffix
   * (one third-party block pluralises it). The per-day count itself is read by the factory into
   * the legres resource.
   */
  get isLegendaryResistance(): boolean {
    return (/^Legendary Resistances?\b/i).test(this.name);
  }

  override _getActivitiesType() {
    // lets see if we have a save stat for things like Dragon born Breath Weapon
    if (this.isBlockSummary) return null;
    // The trait has no uses of its own (the count lives on the actor resource), which would
    // otherwise drop it through the special-with-no-uses gate below with no activity to spend one.
    if (this.isLegendaryResistance) return "utility";
    if (this.healingAction) {
      if (!this.isAttack && !this.isSave && this.actionData.damageParts.length === 0) {
        // we generate heal activities as additionals;
        return this.#determineLegendaryActionTypeFallback();
      }
    }
    if (this.isAttack) {
      // some attacks will have a save and attack
      // console.warn("isAttack", this.isAttack, this.isSave);
      if (this.isSave) {
        // a multi-mode feature already has one named save activity per section
        if (this.multiSaveSections.length === 0) this.#addSaveAdditionalActivity();
      }
      return "attack";
    }
    if (this.isSave) return "save";
    if (this.actionData.damageParts.length > 0) return "damage";
    // we generate heal activities as additionals;
    if (!this.healingAction && this.actionData.healingParts.length > 0) return null;
    if (this.actionData.activation.type === "special" && !this.actionData.uses.max) {
      return this.#determineLegendaryActionTypeFallback();
    }
    if (this.actionData.activation.type && !this.healingAction) return "utility";
    // legendary actions are a special case and need an action to be marked as a legendary feature
    if (this.type === "legendary") return "utility";
    return this.#determineLegendaryActionTypeFallback();
  }

  get #autoEffectFlags(): IItemFlagConfig & { ddbimporter: NonNullable<IItemFlagConfig["ddbimporter"]> } {
    const flags: IItemFlagConfig & { ddbimporter: NonNullable<IItemFlagConfig["ddbimporter"]> } = {
      ddbimporter: {},
    };

    // An attack's condition comes from its save. A multi-mode attack has no "Save" activity, only
    // one named save per mode (Orthon's crossbow bolts), so it matches saves by type and the
    // section scoping keeps each condition on the modes that name it.
    if (this.isAttack && this.isSave && this.multiSaveSections.length > 0) {
      flags.ddbimporter.activityTypesMatch = ["save"];
    } else if (this.isAttack && this.isSave) {
      flags.ddbimporter.activityMatch = "Save";
    } else if (this.#hasSaveBesideCast
      && Object.values(this.data.system.activities ?? {}).some((activity) => activity.type === "cast")) {
      // the condition is the save's, never the cast's (Illusory Disguise's Frightened)
      flags.ddbimporter.activityTypesMatch = ["save"];
    }
    return flags;
  }

  _generateAutoEffects({ html, addToMonster = true }: { html: string; addToMonster?: boolean }) {
    const overtimeGenerator = new Effects.MidiOverTimeEffect({
      document: this.data,
      actor: this.ddbMonster.npc,
      otherDescription: html,
      flags: this.#autoEffectFlags,
      addToMonster,
    });

    const deps = Effects.AutoEffects.effectModules();
    if (!deps.hasCore || !this.ddbMonster.addMonsterEffects) {
      logger.debug(`Adding Condition Effects to ${this.name}`);
      overtimeGenerator.generateConditionOnlyEffect();
    } else if (this.ddbMonster.addMonsterEffects) {
      logger.debug(`Adding Over Time Effects to ${this.name}`);
      overtimeGenerator.generateOverTimeEffect();
    }
    return overtimeGenerator;
  }

  /**
   * The statuses an effect imposes itself, without those another of its statuses implies: Stunned
   * brings Incapacitated, which is not the condition a mode naming "incapacitated" imposes.
   */
  static ownStatuses(statuses: Iterable<string>): string[] {
    const list = Array.from(statuses);
    const implied = (status: string) => list.some((other) => other !== status
      && (CONFIG.DND5E.conditionTypes[other]?.statuses ?? []).includes(status));
    return list.filter((status) => !implied(status));
  }

  /** The condition effects built from one mode's own text, keyed by effect id, with that mode's section. */
  #sectionConditionEffects = new Map<string, string>();

  /**
   * One condition effect per mode of a multi-mode feature whose own text imposes a condition the
   * feature's effect does not carry.
   *
   * The feature's condition is read from its first save-and-condition clause only, so Sphinx of
   * Valor's Roar got the Second Roar's Paralyzed and nothing for the First Roar's Frightened or
   * the Third Roar's Prone. Each mode is read on its own, named after its label, and kept on its
   * own mode's activity by `#scopeSectionStatusEffects`.
   */
  #generateSectionConditionEffects() {
    const sections = this.multiSaveSections.map(({ slice }) => slice);
    if (sections.length < 2) return;
    this.data.effects ??= [];
    const carried = new Set(this.data.effects.flatMap((effect) => DDBMonsterFeature.ownStatuses(effect.statuses ?? [])));
    for (const slice of sections) {
      const generator = new Effects.MidiOverTimeEffect({
        document: this.data,
        actor: this.ddbMonster.npc,
        otherDescription: utils.stripHtml(slice.section),
        flags: this.#autoEffectFlags,
        addToMonster: false,
      });
      generator.generateConditionOnlyEffect();
      const effect = generator.effect;
      const statuses = DDBMonsterFeature.ownStatuses(effect.statuses ?? []);
      // the mode's own condition comes first; a rider beside it ("While poisoned in this way, it is
      // incapacitated") is not a reason for a second effect when the condition is already carried
      if (statuses.length === 0 || carried.has(statuses[0])) continue;
      statuses.forEach((status) => carried.add(status));
      const label = DDBActivityFactoryMixin.multiSaveActivityName(slice.rawLabel);
      if (label) effect.name = `${label}: ${(effect.name ?? "").replace(/^Status:\s*/, "")}`;
      effect._id ??= foundry.utils.randomID();
      this.data.effects.push(effect);
      this.#sectionConditionEffects.set(effect._id, slice.section);
    }
  }

  /**
   * A condition the save adds only for some targets or at a later stage ("fails by 5 or more",
   * "instead of the Restrained condition") gets an effect of its own beside the feature's, named
   * for when it applies, so the GM applies it then. Statuses the feature already carries are left
   * out, and the effect links like the feature's own condition. One that lasts "for the same
   * duration" takes the feature's own condition's duration.
   */
  #generateExtraConditionEffects() {
    this.data.effects ??= [];
    const carried = new Set(this.data.effects.flatMap((effect) => Array.from(effect.statuses ?? [])));
    const primary = this.data.effects.find((effect) => Array.from(effect.statuses ?? []).length > 0);
    for (const { status, qualifier, sameDuration } of DDBDescriptions.extraConditionClauses(this.strippedHtml)) {
      const generator = new Effects.MidiOverTimeEffect({
        document: this.data,
        actor: this.ddbMonster.npc,
        otherDescription: this.strippedHtml,
        flags: this.#autoEffectFlags,
        addToMonster: false,
        conditionStatus: status,
      });
      generator.generateConditionOnlyEffect();
      const effect = generator.effect;
      const statuses = Array.from(effect.statuses ?? []).filter((entry) => !carried.has(entry));
      if (statuses.length === 0) continue;
      effect.statuses = statuses;
      statuses.forEach((entry) => carried.add(entry));
      effect.name = `${status.conditionName} (${qualifier})`;
      if (sameDuration && primary?.duration) effect.duration = foundry.utils.deepClone(primary.duration);
      effect._id ??= foundry.utils.randomID();
      this.data.effects.push(effect);
    }
  }

  /**
   * The activity type a text-read penalty on the target links to: the feature's one save, else its
   * one attack or damage roll, else its only activity. Several of that kind are several options (a
   * lair's actions, a tattoo's boons), and which one carries the penalty is not known here.
   */
  get #riderLinkType(): string | null {
    const activities = Object.values(this.data.system.activities ?? {}) as { type: string }[];
    const linkType = ["save", "attack", "damage"].find((type) => activities.some((activity) => activity.type === type))
      ?? (activities.length === 1 ? activities[0].type : null);
    if (!linkType || activities.filter((activity) => activity.type === linkType).length !== 1) return null;
    return linkType;
  }

  /**
   * The text a penalty linked to that activity is read from: a lair option's activity carries its
   * own section, so Temporal Lag's lost reaction is no part of the Temporal Fling save beside it.
   */
  #riderText(linkType: string): string {
    const linked = Object.values(this.data.system.activities ?? {}).find((activity) => activity.type === linkType);
    const section = linked?.description?.value;
    return section ? utils.stripHtml(section) : this.#sharedOptionText;
  }

  /**
   * The feature's text without its per-variant options when it offers one to each variant: the
   * Animal Lord's Animal Spirit has "Fortify (Forager Only)", "Marked as Prey (Hunter Only)" and
   * "Pesky Swarm (Sage Only)", and only the Sage's swarm gives the target Disadvantage. A lone
   * "(Sage Only)" option, as the Sage's own stat block prints it, is kept.
   */
  get #sharedOptionText(): string {
    const slices = DDBDescriptions.sections(this.html);
    const variants = slices.filter((slice) => (/\(\s*[^()]+\bOnly\s*\)$/i).test(slice.rawLabel));
    if (variants.length < 2) return this.strippedHtml;
    // cut each option from its label to the next section, last first so earlier offsets hold
    const html = [...variants].reverse().reduce((text, slice) => {
      const next = slices.find((other) => other.start > slice.start)?.start ?? text.length;
      return `${text.slice(0, slice.start)}${text.slice(next)}`;
    }, this.html);
    return utils.stripHtml(html);
  }

  /** The effect #generateSpeedEffect built on its own, with the duration it read. */
  #speedEffect: { id: string; seconds: number | null; expiry: T5eEffectExpiry | null } | null = null;

  /**
   * A speed penalty the feature puts on its target ("the target's Speed decreases by 10 feet until
   * the end of its next turn") becomes a movement change. One tied to a condition ("Until the curse
   * ends, ... its Speed is reduced by 10 feet") joins that condition's effect; any other gets an
   * effect of its own, linked like the feature's condition. A feature that already changes speed
   * (an enricher's effect) or has no activity to apply it is left alone.
   */
  #generateSpeedEffect() {
    this.data.effects ??= [];
    const linkType = this.#riderLinkType;
    if (!linkType) return;
    const changesSpeed = this.data.effects.some((effect) => (effect.system?.changes ?? [])
      .some((change) => change.key.startsWith("system.attributes.movement")));
    if (changesSpeed) return;
    const reduction = DDBDescriptions.speedReduction(this.#riderText(linkType));
    if (!reduction) return;
    const C = Effects.ChangeHelper;
    const change = reduction.mode === "bonus"
      ? C.movementBonusChange(reduction.value, 20)
      : C.movementMultiplierChange(reduction.value, 20);
    const carrier = reduction.ridesOn
      ? this.data.effects.find((effect) => (effect.statuses ?? []).includes(reduction.ridesOn as string))
      : undefined;
    if (carrier) {
      carrier.system ??= {};
      (carrier.system.changes ??= []).push(change);
      return;
    }
    const label = reduction.mode === "bonus"
      ? `Speed ${reduction.value} ft`
      : reduction.value === "0.5" ? "Half Speed" : "Speed 0";
    // named for the feature without its "(Recharge 5-6)" or form suffix
    const effect = Effects.AutoEffects.BaseEffect(this.data, `${this.name.split("(")[0].trim()}: ${label}`, {
      transfer: false,
      durationSeconds: null,
    });
    effect.system.changes.push(change);
    if (reduction.seconds) {
      effect.duration.value = reduction.seconds;
      effect.duration.units = "seconds";
    }
    if (reduction.expiry) applyNativeExpiry(effect, reduction.expiry);
    foundry.utils.setProperty(effect, "flags.ddbimporter.activityTypesMatch", [linkType]);
    effect._id ??= foundry.utils.randomID();
    this.data.effects.push(effect);
    this.#speedEffect = { id: effect._id, seconds: reduction.seconds, expiry: reduction.expiry };
  }

  /**
   * A feature taking its target's Reactions away ("the target can't take Reactions until the start
   * of its next turn") fails the target's Reaction activities under AC5e and sets midi's noReaction.
   * A loss tied to a condition ("While Charmed, the target ... can't take Reactions") joins that
   * condition's effect, one lasting as long as the speed penalty's own effect joins it ("its Speed
   * is halved, it can't take Reactions"), and any other gets an effect of its own, linked like the
   * speed penalty. A feature with an effect already about Reactions (an enricher's) is left alone.
   */
  #generateNoReactionsEffect() {
    this.data.effects ??= [];
    const linkType = this.#riderLinkType;
    if (!linkType) return;
    const noReactionKeys = ["flags.automated-conditions-5e.use.fail", "flags.midi-qol.noReaction"];
    const handled = this.data.effects.some((effect) => (/\breactions?\b/i).test(`${effect.name} ${effect.description ?? ""}`)
      || effect.img === Effects.MidiEffects.NO_REACTIONS_ICON
      || (effect.system?.changes ?? []).some((change) => noReactionKeys.includes(change.key)));
    if (handled) return;
    const loss = DDBDescriptions.noReactions(this.#riderText(linkType));
    if (!loss) return;
    const C = Effects.ChangeHelper;
    const changes = [
      ...(this.useMidiAutomations ? [C.midiNoReactionsChange()] : []),
      ...(Effects.AutoEffects.effectModules().ac5eInstalled ? [C.ac5eNoReactionsChange()] : []),
    ];
    const carrier = loss.ridesOn
      ? this.data.effects.find((effect) => (effect.statuses ?? []).includes(loss.ridesOn as string))
      : undefined;
    if (carrier) {
      carrier.system ??= {};
      (carrier.system.changes ??= []).push(...changes);
      return;
    }
    const speed = this.#speedEffect;
    const speedEffect = speed && speed.seconds === loss.seconds && speed.expiry === loss.expiry
      ? this.data.effects.find((effect) => effect._id === speed.id)
      : undefined;
    if (speedEffect) {
      speedEffect.system ??= {};
      (speedEffect.system.changes ??= []).push(...changes);
      speedEffect.name = `${speedEffect.name}, No Reactions`;
      return;
    }
    const effect = Effects.AutoEffects.BaseEffect(this.data, `${this.name.split("(")[0].trim()}: No Reactions`, {
      transfer: false,
      durationSeconds: null,
      description: "Can't take Reactions.",
    });
    effect.system.changes.push(...changes);
    if (loss.seconds) {
      effect.duration.value = loss.seconds;
      effect.duration.units = "seconds";
    }
    if (loss.expiry) applyNativeExpiry(effect, loss.expiry);
    foundry.utils.setProperty(effect, "flags.ddbimporter.activityTypesMatch", [linkType]);
    effect._id ??= foundry.utils.randomID();
    this.data.effects.push(effect);
  }

  /**
   * A feature stopping its target's healing ("the target can't regain hit points until the start of
   * the priest's next turn") gives it immunity to healing, as the Chill Touch spell does. Placed as
   * the lost Reactions are: on the condition it rides on ("While poisoned in this way, the target
   * can't regain hit points"), else on the speed penalty's effect when it lasts as long, else on an
   * effect of its own, which also carries the condition it rides on when the feature does not build
   * it. A feature with an effect already blocking healing (an enricher's) is left alone.
   */
  #generateNoHealingEffect() {
    this.data.effects ??= [];
    const riderType = this.#riderLinkType;
    // a lone heal is the monster's own ("Tol Kharash regains 26 (4d12) Hit Points")
    if (!riderType || riderType === "heal") return;
    const change = Effects.ChangeHelper.damageImmunityChange("healing", 30);
    const handled = this.data.effects.some((effect) => (effect.system?.changes ?? [])
      .some((existing) => existing.key === change.key && existing.value === change.value));
    if (handled) return;
    const text = this.#riderText(riderType);
    const loss = DDBDescriptions.noHealing(text);
    if (!loss) return;
    // a hit that blocks healing before any save is named ("If the target is a creature, it can't
    // regain hit points for 1 minute. The target can make a ... saving throw at the end of each of
    // its turns, ending this effect") is the hit's, not the save that ends it
    const activities = Object.values(this.data.system.activities ?? {}) as { type: string }[];
    const blocks = /\b(?:can['’]t|cannot|can not) regain (?:hit points|HP)\b/i;
    const restriction = text.search(blocks);
    // one of a list the monster picks from ("suffer one of the following effects of the cambium's
    // choice") is applied by hand; a hit or outcome after the list ("Hit: The target can't regain
    // ...") is not one of its options
    const menu = restriction === -1 ? -1 : text.slice(0, restriction).search(/\bone of the following\b/i);
    if (menu !== -1 && !(/\b(?:Hit|Failure|Success):/).test(text.slice(menu, restriction))) return;
    const firstSave = text.search(/\bsaving throw\b/i);
    const linkType = riderType === "save" && restriction !== -1 && (firstSave === -1 || restriction < firstSave)
      && activities.filter((activity) => activity.type === "attack").length === 1
      ? "attack"
      : riderType;
    // the condition's effect, as a status or as DAE's status macro change
    const carrier = loss.ridesOn
      ? this.data.effects.find((effect) => (effect.statuses ?? []).includes(loss.ridesOn as string)
        || (effect.system?.changes ?? []).some((existing) => existing.key === "macro.StatusEffect" && existing.value === loss.ridesOn))
      : undefined;
    if (carrier) {
      carrier.system ??= {};
      (carrier.system.changes ??= []).push(change);
      return;
    }
    const sentence = text.split(/(?<=[.!?])\s+/).find((part) => blocks.test(part)) ?? "";
    // a condition the feature names but does not build itself ("take 26 (4d12) cold damage and become
    // poisoned. While poisoned in this way, the creature can't regain hit points") is built here
    // with the healing block; one reached only by a later stage ("Failure by 5 or more: ... the
    // target becomes cursed", "a creature that fails two of these saving throws") is left to the GM
    const status = loss.ridesOn
      ? DICTIONARY.conditions.find((condition) => condition.foundry === loss.ridesOn && condition.ddbId !== null)
      : undefined;
    // the sentence giving the target the condition sets how long it lasts and whether a success
    // escapes it ("On a success or failure, the creature has the poisoned condition for 1 hour")
    let conditionSentence = "";
    if (loss.ridesOn && status) {
      conditionSentence = DDBDescriptions.conditionGivenSentence(text, loss.ridesOn) ?? "";
      const joined = text.replace(/(?<=[a-z0-9)][.!?])(?=[A-Z])/g, " ");
      const named = conditionSentence ? joined.indexOf(conditionSentence) : -1;
      const laterStage = joined.search(/\bFailure by \d+ or more\b|\bfails? (?:two|three|\d+) of (?:these|the) saving throws\b/i);
      if (named === -1 || (laterStage !== -1 && laterStage < named)) return;
    }
    // a penalty listed with the speed penalty ("While interdicted, a creature's speed is halved, ...
    // and they can't regain hit points") shares its effect, as does one lasting exactly as long
    const withSpeed = !status && (/\bspeed\b/i).test(sentence);
    if (loss.ridesOn && !status && !withSpeed) return;
    const speed = this.#speedEffect;
    const sameDuration = speed && speed.seconds === loss.seconds && speed.expiry === loss.expiry;
    const speedEffect = speed && (withSpeed || (sameDuration && (loss.seconds || loss.expiry)))
      ? this.data.effects.find((effect) => effect._id === speed.id)
      : undefined;
    // only when the same roll gives both: a hit's block does not wait on the save that halves speed
    const speedLink = foundry.utils.getProperty(speedEffect ?? {}, "flags.ddbimporter.activityTypesMatch") as string[] | undefined;
    if (speedEffect && (!speedLink || speedLink.includes(linkType))) {
      speedEffect.system ??= {};
      (speedEffect.system.changes ??= []).push(change);
      speedEffect.name = `${speedEffect.name}, No Healing`;
      return;
    }
    const effect = Effects.AutoEffects.BaseEffect(this.data, `${this.name.split("(")[0].trim()}: No Healing`, {
      transfer: false,
      durationSeconds: null,
      description: "Can't regain Hit Points.",
    });
    effect.system.changes.push(change);
    let { seconds, expiry } = loss;
    if (status) {
      effect.name = `${this.name.split("(")[0].trim()}: ${status.label}`;
      effect.description = `${status.label}. Can't regain Hit Points.`;
      Effects.ChangeHelper.addStatusEffectChange({ effect, statusName: status.foundry });
      if (!seconds && !expiry) {
        const duration = DDBDescriptions.getDuration(conditionSentence, false);
        seconds = duration.seconds;
        expiry = duration.expiry;
      }
      if ((/^(?:On a (?:success or failure|failure or success)|(?:Success or Failure|Failure or Success):)/i).test(conditionSentence)) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.effectOnSave", true);
      }
    }
    if (seconds) {
      effect.duration.value = seconds;
      effect.duration.units = "seconds";
    }
    if (expiry) applyNativeExpiry(effect, expiry);
    foundry.utils.setProperty(effect, "flags.ddbimporter.activityTypesMatch", [linkType]);
    effect._id ??= foundry.utils.randomID();
    this.data.effects.push(effect);
  }

  /**
   * A feature giving its target Disadvantage on attack rolls ("the target's Speed is halved, and it
   * has Disadvantage on attack rolls"), and on the ability checks and saving throws listed with
   * them, or on saving throws alone ("the target has disadvantage on saving throws until the start
   * of its next turn", "on Wisdom saving throws"), as dnd5e's roll modes. Placed as the lost Reactions
   * are: on the condition it rides on, else on the speed penalty's effect when it lasts as long or
   * names no duration of its own, else on an effect of its own. A feature with an effect already setting the attack mode, or for
   * saves alone a save mode (an enricher's, a condition's own) is left alone.
   */
  #generateAttackDisadvantageEffect() {
    this.data.effects ??= [];
    const linkType = this.#riderLinkType;
    if (!linkType) return;
    const text = this.#riderText(linkType);
    const attack = DDBDescriptions.attackDisadvantage(text);
    const savesOnly = attack ? null : DDBDescriptions.saveDisadvantage(text);
    const penalty = attack ?? (savesOnly ? { ...savesOnly, checks: false } : null);
    if (!penalty) return;
    const handled = this.data.effects.some((effect) => (effect.system?.changes ?? [])
      .some((change) => attack
        ? change.key.startsWith("system.rolls.attack") || (/\bdisadvantage\.attack\b/i).test(change.key)
        : (/^system\.abilities\.\w+\.save\.roll\.mode$/).test(change.key) || (/\bdisadvantage\.(?:ability\.)?save\b/i).test(change.key)));
    if (handled) return;
    const C = Effects.ChangeHelper;
    // per ability, as dnd5e drops an actor-wide check or save mode on actors without stored roll data
    const changes = [
      ...(attack ? [C.disadvantageAttackChange()] : []),
      ...(penalty.checks ? DICTIONARY.actor.abilities.map((ability) => C.disadvantageAbilityCheckChange(ability.value)) : []),
      ...penalty.saves.map((ability) => C.disadvantageAbilitySaveChange(ability)),
      ...(penalty.deathSaves ? [C.disadvantageDeathSaveChange()] : []),
    ];
    const saves = penalty.saves.length > 0;
    const label = !attack ? "Save Disadvantage" : penalty.checks || saves ? "Disadvantage" : "Attack Disadvantage";
    const carrier = penalty.ridesOn
      ? this.data.effects.find((effect) => (effect.statuses ?? []).includes(penalty.ridesOn as string))
      : undefined;
    if (carrier) {
      // a condition that already imposes it (Poisoned, Blinded) needs no second copy
      if (attack && !penalty.checks && !saves
        && ["poisoned", "blinded", "frightened", "restrained", "prone"].includes(penalty.ridesOn as string)) return;
      carrier.system ??= {};
      (carrier.system.changes ??= []).push(...changes);
      return;
    }
    const speed = this.#speedEffect;
    // a native expiry ends both at the same moment, whatever round count each sentence gave; a
    // penalty whose clause names no duration ("it has disadvantage on Dexterity saving throws, and
    // it can't use reactions for 1 minute") takes the speed penalty's
    const untimed = !penalty.expiry && !penalty.seconds;
    const speedEffect = speed && (untimed || (speed.expiry === penalty.expiry && (speed.expiry || speed.seconds === penalty.seconds)))
      ? this.data.effects.find((effect) => effect._id === speed.id)
      : undefined;
    if (speedEffect) {
      speedEffect.system ??= {};
      (speedEffect.system.changes ??= []).push(...changes);
      speedEffect.name = `${speedEffect.name}, ${label}`;
      return;
    }
    const effect = Effects.AutoEffects.BaseEffect(this.data, `${this.name.split("(")[0].trim()}: ${label}`, {
      transfer: false,
      durationSeconds: null,
      description: `Has Disadvantage on ${[
        ...(attack ? ["attack rolls"] : []),
        ...(penalty.checks ? ["ability checks"] : []),
        ...(penalty.deathSaves
          ? ["saving throws"]
          : saves ? [`${penalty.saves.map((ability) => utils.capitalize(DICTIONARY.actor.abilities.find((entry) => entry.value === ability)?.long ?? ability)).join(" and ")} saving throws`] : []),
      ].join(", ")}.`,
    });
    effect.system.changes.push(...changes);
    if (penalty.seconds) {
      effect.duration.value = penalty.seconds;
      effect.duration.units = "seconds";
    }
    if (penalty.expiry) applyNativeExpiry(effect, penalty.expiry);
    foundry.utils.setProperty(effect, "flags.ddbimporter.activityTypesMatch", [linkType]);
    effect._id ??= foundry.utils.randomID();
    this.data.effects.push(effect);
  }

  async _generateEffects() {
    this._generateAutoEffects({ html: this.strippedHtml });

    if (this.enricher.clearAutoEffects) this._clearAutoEffects();
    const effects = await this.enricher.createEffects();
    this.data.effects ??= [];
    this.data.effects.push(...effects);
    // after the enricher's own effects, so a condition it already builds (a lair zone's) is not doubled
    if (!this.enricher.clearAutoEffects) {
      this.#generateSectionConditionEffects();
      this.#generateExtraConditionEffects();
      this.#generateSpeedEffect();
      this.#generateNoReactionsEffect();
      this.#generateAttackDisadvantageEffect();
      this.#generateNoHealingEffect();
      if (this.useMidiAutomations) this.data.effects = Effects.MidiEffects.addNoReactionsMarkers(this.data.effects);
    }
    this.enricher.createDefaultEffects();

    // Effect hints matched to the "Versatile" activity follow the damage mode that replaces it,
    // or the name the alternative took from its condition.
    const versatileRename = this.ddbMonsterDamage.replacesVersatile && this.ddbMonsterDamage.damageModes.length
      ? this.ddbMonsterDamage.damageModes[0].name
      : this.#versatileName;
    if (versatileRename !== "Versatile") {
      const name = versatileRename;
      for (const effect of this.data.effects) {
        if (foundry.utils.getProperty(effect, "flags.ddbimporter.activityMatch") === "Versatile") {
          foundry.utils.setProperty(effect, "flags.ddbimporter.activityMatch", name);
        }
        const matches = foundry.utils.getProperty(effect, "flags.ddbimporter.activitiesMatch") as string[] | undefined;
        if (matches?.includes("Versatile")) {
          foundry.utils.setProperty(effect, "flags.ddbimporter.activitiesMatch", matches.map((match) => match === "Versatile" ? name : match));
        }
      }
    }
    this._activityEffectLinking();
    this.#scopeDamageModeEffects();
    this.#scopeSectionStatusEffects();
    this.#scopeFlatSaveStatusEffects();
    this.#scopeLairOptionStatusEffects();
    this._activityBehaviorNaming();
    this._activityDisplayDefaults();

    Effects.AutoEffects.forceDocumentEffect(this.data);
  }

  /** Filter only attack links; saves and independent follow-up activities keep their own riders. */
  #scopeDamageModeEffects() {
    const damage = this.ddbMonsterDamage;
    if (!damage.damageModes.length) return;
    const normalStatuses = monsterDamageAppliedStatuses(damage.normalHit);
    const primary = Object.values(this.data.system.activities).find((activity) => activity.type === "attack");
    const removeStatuses = (activity: I5eActivity, statuses: Set<string>) => {
      activity.effects = activity.effects?.filter((link) => {
        const effect = this.data.effects?.find((candidate) => candidate._id === link._id);
        return !Array.from(effect?.statuses ?? []).some((status) => statuses.has(status.toLowerCase()));
      });
    };
    for (const mode of damage.damageModes) {
      const conditionalStatuses = monsterDamageAppliedStatuses(mode.text);
      const onlyConditional = new Set([...conditionalStatuses].filter((status) => !normalStatuses.has(status)));
      if (primary) removeStatuses(primary, onlyConditional);
      const variant = Object.values(this.data.system.activities).find((activity) => activity.type === "attack" && activity.name === mode.name);
      if (!variant) continue;
      // Already-affected targets receive the extra damage instead of reapplying the condition.
      if ((/\balready\b/i).test(mode.condition)) {
        const existing = new Set([...normalStatuses].filter((status) => new RegExp(`\\b${status}\\b`, "i").test(mode.condition)));
        removeStatuses(variant, existing);
      }
    }
  }

  /**
   * On a multi-mode feature, keep a condition effect only on the modes whose own section names it.
   *
   * The auto condition effects are read from the whole feature and carry no activity match, so
   * linking puts every one on every section activity: a lair block's Prone lands on each option.
   * Only effects with no name filter are touched, so enricher hints keep their links, and a
   * condition no section names (stated in a preamble, say) keeps them all. A condition read from
   * one mode's own text (`#generateSectionConditionEffects`) stays on that mode alone.
   */
  #scopeSectionStatusEffects() {
    const option = this.#healOption;
    const sections = new Set([
      ...this.multiSaveSections.map(({ slice }) => slice.section),
      ...(option ? [option.heal.section, option.loneSave?.section ?? ""] : []),
    ].filter((section) => section !== ""));
    if (sections.size < 2) return;
    const sectionActivities = Object.values(this.data.system.activities)
      .filter((activity) => sections.has(activity.description?.value ?? ""))
      .map((activity) => ({ activity, text: utils.stripHtml(activity.description!.value!) }));
    if (sectionActivities.length < 2) return;

    for (const effect of this.data.effects ?? []) {
      const statuses = DDBMonsterFeature.ownStatuses(effect.statuses ?? []).map((status) => status.toLowerCase());
      if (!effect._id || statuses.length === 0) continue;
      const ownSection = this.#sectionConditionEffects.get(effect._id);
      if (ownSection !== undefined) {
        for (const activity of Object.values(this.data.system.activities)) {
          if (activity.description?.value === ownSection) continue;
          activity.effects = activity.effects?.filter((link) => link._id !== effect._id);
        }
        continue;
      }
      if (foundry.utils.hasProperty(effect, "flags.ddbimporter.activityMatch")
        || foundry.utils.hasProperty(effect, "flags.ddbimporter.activitiesMatch")) continue;
      const names = (text: string) => statuses.some((status) => new RegExp(`\\b${status}\\b`, "i").test(text));
      if (!sectionActivities.some(({ text }) => names(text))) continue;
      for (const { activity, text } of sectionActivities) {
        if (names(text)) continue;
        activity.effects = activity.effects?.filter((link) => link._id !== effect._id);
      }
    }
  }

  /**
   * On a feature with several saves and no labelled modes, keep a condition only on the saves
   * whose own stretch of text names it: Iymrith's lair put Blinded on its Dexterity save and its
   * Constitution save alike. Each save's stretch runs from its save to the next one, so the
   * "On a failed save, ... knocked prone" that follows a save stays with it. Effects with a name
   * filter are left alone, and a condition no stretch names keeps every link.
   */
  #scopeFlatSaveStatusEffects() {
    if (this.multiSaveSections.length >= 2) return;
    const text = DDBDescriptions.plainText(DDBDescriptions.stripTables(this.#saveHtml));
    // a swallower's own roll to keep its meal down is no save of the target's: its stretch ("If the
    // behir dies, a swallowed creature is no longer restrained") must not take the target's conditions
    const saves = DDBDescriptions.parseSaves(DDBDescriptions.stripTables(this.#saveHtml))
      .filter((save) => !DDBDescriptions.isSwallowerRollAt(text, save.index))
      .sort((a, b) => a.index - b.index);
    if (new Set(saves.map((save) => DDBDescriptions.saveKey(save))).size < 2) return;
    const spans = new Map<string, string>();
    saves.forEach((save, i) => {
      const key = DDBDescriptions.saveKey(save);
      const span = text.slice(save.index, saves[i + 1]?.index ?? text.length);
      spans.set(key, `${spans.get(key) ?? ""} ${span}`);
    });
    const saveActivities = Object.values(this.data.system.activities)
      .filter((activity): activity is I5eSaveActivity => activity.type === "save" && "save" in activity && !!activity.save)
      .map((activity) => ({
        activity,
        text: spans.get(DDBDescriptions.saveKey({
          ability: Array.from(activity.save.ability ?? []),
          dc: { calculation: activity.save.dc?.calculation ?? "", formula: activity.save.dc?.formula ?? "" },
        })),
      }))
      .filter((entry): entry is { activity: I5eSaveActivity; text: string } => entry.text !== undefined);
    if (saveActivities.length < 2) return;

    for (const effect of this.data.effects ?? []) {
      const statuses = DDBMonsterFeature.ownStatuses(effect.statuses ?? []).map((status) => status.toLowerCase());
      if (!effect._id || statuses.length === 0) continue;
      if (foundry.utils.hasProperty(effect, "flags.ddbimporter.activityMatch")
        || foundry.utils.hasProperty(effect, "flags.ddbimporter.activitiesMatch")) continue;
      const names = (span: string) => statuses.some((status) => new RegExp(`\\b${status}\\b`, "i").test(span));
      if (!saveActivities.some(({ text }) => names(text))) continue;
      for (const { activity, text } of saveActivities) {
        if (names(text)) continue;
        activity.effects = activity.effects?.filter((link) => link._id !== effect._id);
      }
    }
  }

  /**
   * A lair option with nothing to roll ("Vanish. The dragon becomes invisible until initiative
   * count 20 on the next round.") had no activity, so it had no card to use. Each labelled option
   * of a "Lair Actions" block (not its Regional Effects) that rolls nothing and has no activity of
   * its name gets a utility one, described by its own text. Options with a save, dice, a heal or an
   * attack are the parser's, and casting or summoning options are the enrichers'.
   */
  /**
   * The checks a creature makes to get out of something, read from their sentences as items read
   * them ("An engulfed creature can try to escape by taking an action to make a DC 16 Strength
   * check", "A creature can be freed if it or another creature takes an action to make a DC 15
   * Strength check"). Monsters only read a bare "escape DC N" before, so worded checks had no
   * activity. A worded escape with the escape DC replaces the bare one: it names the roll. Another
   * release at that DC (a Bird of Prey's "detach the bird") is a different roll and sits beside it.
   */
  #queueReleaseChecks() {
    // An enricher's own extras (an engulf's ongoing damage, a web's zone) used to hide the parsed
    // check; it is only left out when one of those extras is a check already (Whelm's Pull Free).
    const enricherCheck = (this.enricher.additionalActivities ?? []).some((extra) => extra.init?.type === "check"
      || extra.build?.generateCheck === true || !!extra.build?.checkOverride);
    if (enricherCheck) return;
    const before = this.additionalActivities.length;
    this._checkActivityGeneration({ text: this.html, bareEscape: false, besideEnricherExtras: true });
    const worded = this.additionalActivities.slice(before);
    if (worded.length === 0) return;
    const dcOf = (outline: IAdditionalActivityOutline) => String(foundry.utils.getProperty(outline, "options.checkOverride.dc.formula") ?? "");
    for (let i = before - 1; i >= 0; i--) {
      const outline = this.additionalActivities[i];
      if (outline.type !== "check" || outline.name !== "Escape Check") continue;
      const replacement = worded.find((check) => check.name === "Escape Check" && dcOf(check) === dcOf(outline));
      if (!replacement) continue;
      this.additionalActivities.splice(i, 1);
    }
  }

  /** The option texts given an activity of their own by `#queueLairOptionUtilities`. */
  #lairOptionSections: string[] = [];

  /**
   * A lair option keeps a condition read from the lair only when its own text names it (Mossy
   * Sludge's Poisoned); otherwise linking would give Vanish the lair's Charmed. The lone save
   * option the primary describes is held to the same rule, as the other options are not saves
   * that could claim their conditions.
   */
  #scopeLairOptionStatusEffects() {
    const loneSave = this.#healOption ? null : this.#lairLoneSave;
    const sections = new Set([...this.#lairOptionSections, ...(loneSave ? [loneSave.section] : [])]);
    if (sections.size === 0) return;
    for (const activity of Object.values(this.data.system.activities)) {
      const section = activity.description?.value ?? "";
      if (!sections.has(section)) continue;
      const text = utils.stripHtml(section);
      activity.effects = activity.effects?.filter((link) => {
        const effect = this.data.effects?.find((candidate) => candidate._id === link._id);
        if (!effect || foundry.utils.hasProperty(effect, "flags.ddbimporter.activityMatch")
          || foundry.utils.hasProperty(effect, "flags.ddbimporter.activitiesMatch")) return true;
        const statuses = DDBMonsterFeature.ownStatuses(effect.statuses ?? []);
        return statuses.length === 0 || statuses.some((status) => new RegExp(`\\b${status}\\b`, "i").test(text));
      });
    }
  }

  /** The lair options that cast a spell, built by `#buildLairCastOptions`. */
  #lairCastOptions: { name: string; section: string; text: string; spells: IMonsterSpellcastingSpell[]; nameFromSpell: boolean }[] = [];

  /**
   * The spells a lair option casts: "The dragon casts the forcecage spell, using its spell save DC
   * and requiring no spell components", "The morkoth casts darkness, dispel magic, or misty step",
   * "The baernaloth uses Spellcasting to cast detect thoughts", "casts the creation spell (as a
   * 9th-level spell)". A repeat count ("four times") has no home on a cast activity.
   */
  static lairOptionSpells(text: string): IMonsterSpellcastingSpell[] {
    const match = (/\b(?:casts|to cast)(?: the)? (?<spells>.+?)(?= spells?\b|[.(;:]|,? (?:using|requiring|affecting|targeting|without|but|on|in|at|as|four times|three times|twice)\b)/i).exec(text);
    if (!match?.groups) return [];
    const names = DDBDescriptions.splitStringByComma(match.groups.spells.replace(/,? or /g, ", "))
      .map((name) => name.trim())
      // "each creature that casts a spell" casts nothing of the monster's
      .filter((name) => name !== "" && !(/^(?:an?|any|one|that|this|its)\b/i).test(name));
    const level = (/\b(?:as an?|at) (\d)(?:st|nd|rd|th)[- ]level\b/i).exec(text)?.[1];
    const noConcentration = (/\b(?:doesn't|does not|without) requir(?:e|es|ing) concentration\b/i).test(text);
    return names.map((name) => ({
      name,
      ...(level ? { level } : {}),
      ...(noConcentration ? { noConcentration: true } : {}),
    }));
  }

  /**
   * Build each lair cast option as cast activities named for the option, with the ability, save DC
   * and waived components its own text gives (Deep Torpor's "using Charisma as the spellcasting
   * ability (spell save DC 16)"). No slot is spent: dnd5e casts through the activity's cached spell,
   * which skips slot consumption for a linked cast whatever its spellSlot flag. Built whether or not the monster's
   * Spellcasting uses cast activities: a 2014 monster's spell items come from its own spell list,
   * which a lair spell is not on. An option whose spell is not in the spell compendium keeps its
   * text in a utility.
   */
  async #buildLairCastOptions() {
    for (const option of this.#lairCastOptions) {
      this.#lairOptionSections.push(option.section);
      const built = await this.#buildSpellcastingActivities(option.spells, {
        castingData: this.#getSpellcastingData(option.text),
        // an unlabelled option's made-up name ("Shadow") says less than "Darkness"
        name: option.nameFromSpell ? undefined : option.name,
        nameFromSpell: option.nameFromSpell,
        description: option.section,
        quietMissing: true,
        keepSpellTarget: true,
      });
      if (built > 0) continue;
      this.additionalActivities.push({
        name: option.name,
        type: "utility",
        options: {
          data: { description: { value: option.section } },
          generateConsumption: false,
          generateTarget: false,
          generateRange: false,
        },
      } as IAdditionalActivityOutline);
    }
  }

  #queueLairOptionUtilities() {
    const options = this.#lairOptions;
    if (options.length < 2) return;

    const normal = (name: string | null | undefined) => (name ?? "").replace(/[’]/g, "'").trim().toLowerCase();
    const taken = [
      ...Object.values(this.data.system.activities).map((activity) => activity.name),
      ...this.additionalActivities.map((outline) => outline.name),
      ...(this.enricher.additionalActivities ?? []).map((extra) => extra.init?.name ?? extra.action?.name ?? extra.overrides?.name),
    ].map(normal).filter(Boolean);
    const described = new Set(Object.values(this.data.system.activities).map((activity) => activity.description?.value ?? ""));
    // read elsewhere: a save (the primary or a multi-save sibling), a stat block attack, a summon,
    // and a "regains 22 (4d10) hit points" healing option; "A character can use an action to pray
    // ..." is something the monster's foes do, not a lair action
    const readElsewhere = (text: string) => DDBDescriptions.parseSaves(text).length > 0
      || (/^(?:an?|any) (?:character|creature|player)\b[^.]*?\bcan\b[^.]*?\baction\b/i).test(text.trim())
      || (/\b(?:Melee|Ranged)(?: Weapon| Spell)? Attack/i).test(text)
      || (/\bsummons?\b/i).test(text)
      || DDBMonsterDamage.REGAIN_EXPRESSION.test(text);

    for (const { slice, name } of options) {
      if (described.has(slice.section)) continue;
      const label = normal(name);
      if (taken.some((entry) => entry === label || entry.startsWith(`${label} `) || entry.endsWith(`: ${label}`))) continue;
      const text = utils.stripHtml(slice.section);
      if (readElsewhere(text)) continue;
      // "causes four gas spores to appear": the LairActions enricher summons the creatures
      const summon = parseSummon(stripBlock(monsterLinksToResidue(slice.section).html));
      if (summon?.tagged && summon.creatures.length > 0) continue;
      const spells = DDBMonsterFeature.lairOptionSpells(text);
      if (spells.length > 0) {
        taken.push(label);
        this.#lairCastOptions.push({ name, section: slice.section, text, spells, nameFromSpell: this.#syntheticLairLabels.has(name) });
        continue;
      }
      // "each creature ... that casts a spell" names no spell of the monster's
      if ((/\bcasts?\b/i).test(text)) continue;
      taken.push(label);
      this.#lairOptionSections.push(slice.section);
      this.additionalActivities.push(this.#lairDiceOption(name, slice.section, text) ?? {
        name,
        type: "utility",
        options: {
          data: { description: { value: slice.section } },
          generateConsumption: false,
          generateTarget: false,
          generateRange: false,
        },
      } as IAdditionalActivityOutline);
    }
  }

  /**
   * Who a rolling lair option affects, read from its own text. The area is the shape it names
   * (Blood Rain's "10-foot-radius cylinder"); a range is an area only for "each" or "all" ("Each
   * tosculi within 60 feet"), as "one severed zmey head ... within 120 feet" and "up to two
   * creatures within 30 feet" say where the targets are, not what the option covers.
   */
  #lairOptionTarget(section: string, text: string): I5eActivityTarget {
    const target = this.#sectionTarget(section);
    const area = DDBActivityFactoryMixin.areaFromText(text);
    const blank = { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } as I5eActivityTarget["template"];
    if (area) {
      target.template = { ...blank, count: "1", type: area.type, size: area.size, width: area.width } as I5eActivityTarget["template"];
    } else if (!(/\b(?:each|all|every)\b[^.]*?\bwithin \d+/i).test(text)) {
      target.template = blank;
    }
    return target;
  }

  /**
   * A lair option that rolls dice but asks for no save: an attack with its own bonus ("The fist has
   * a +11 bonus to hit"), damage ("Each target takes 9 (2d8) psychic damage"), or healing the
   * regain reader does not take ("gains 19 (3d12) temporary hit points", "regains 10 3d6 hp").
   * Damage wins over a heal that only repeats it ("regains hit points equal to the total damage").
   * Null for an option with nothing to roll, which keeps its utility.
   */
  #lairDiceOption(name: string, section: string, text: string): IAdditionalActivityOutline | null {
    const common = {
      data: { description: { value: section } },
      generateConsumption: false,
      generateRange: false,
      includeBaseDamage: false,
      targetOverride: this.#lairOptionTarget(section, text),
    };
    const damageParts = DDBDescriptions.parseDamageParts(section).parts;
    const bonus = (/([+-]\d+) (?:bonus )?to hit\b|\battack bonus of ([+-]\d+)/i).exec(text);
    if (bonus && damageParts.length > 0) {
      const attack: I5eActivityAttack = {
        ability: "",
        bonus: `${Number.parseInt(bonus[1] ?? bonus[2])}`,
        critical: { threshold: undefined },
        flat: true,
        type: { value: (/\branged\b/i).test(text) ? "ranged" : "melee", classification: "weapon" },
      };
      return {
        name,
        type: "attack",
        options: { ...common, generateAttack: true, attackOverride: attack, generateDamage: true, damageParts },
      } as IAdditionalActivityOutline;
    }
    if (damageParts.length > 0) {
      return {
        name,
        type: "damage",
        options: { ...common, generateDamage: true, damageParts },
      } as IAdditionalActivityOutline;
    }
    const heal = (/\b(?:re)?gains?\s+(?:(\d+)\s*)?\(?(\d*d\d+(?:\s*[-+]\s*\d+)?)?\)?\s+(temporary hit points|hit points|hp)\b/i).exec(text);
    const amount = heal ? heal[2] ?? heal[1] : undefined;
    if (!heal || !amount) return null;
    const temporary = heal[3].toLowerCase() === "temporary hit points";
    const healingPart = SystemHelpers.buildDamagePart({
      damageString: utils.parseDiceString(amount).diceString,
      type: temporary ? "temphp" : "healing",
    });
    return {
      name,
      type: "heal",
      options: { ...common, generateDamage: false, generateHealing: true, healingPart },
    } as IAdditionalActivityOutline;
  }

  #getSpellcastingData(text = this.strippedHtml): IMonsterSpellcastingData {
    const result: IMonsterSpellcastingData = {
      dc: null,
      ability: null, // ability associated
      ignoredComponents: [],
      innateMatch: false,
      concentration: true,
      innate: false,
    };

    // a few stat blocks say "modifier" ("using Charisma as its spellcasting modifier (DC 18)")
    const abilitySearch = /((?:spellcasting ability) (?:is|uses|using) (\w+)| (\w+)(?: as \w+ spellcasting (?:ability|modifier)))/;
    const abilityMatch = text.match(abilitySearch);
    if (abilityMatch) {
      const ability = abilityMatch[2] ?? abilityMatch[3];
      result.ability = ability.toLowerCase().substring(0, 3);
    }

    const dcSearch = /spell\s+save\s+DC\s*(\d+)(?:,|\)|\s)/i;
    const dcMatch = text.match(dcSearch)
      // a bare "(DC 18)" counts only straight after the spellcasting ability it belongs to
      ?? text.match(/spellcasting (?:ability|modifier) \(DC\s*(\d+)\)/i);
    if (dcMatch) {
      result.dc = parseInt(dcMatch[1]);
    }

    result.ignoredComponents = DDBDescriptions.monsterIgnoredComponents(text);

    const noConcentrationSearch = new RegExp(/no concentration|no material components or concentration|no spell components or concentration/);
    const noConcentrationMatch = noConcentrationSearch.test(text);
    if (noConcentrationMatch) {
      result.concentration = false;
    }

    if (this.originalName.startsWith("Innate Spellcasting")) {
      result.innate = true;
    }

    return result;
  }

  #generateSpellcastingData() {
    this.spellCastingData = this.#getSpellcastingData();
  }

  async #getCastSpellActivitySpellData(spellData: IMonsterSpellcastingSpell, compendiumSpell: any, {
    castingData = this.spellCastingData, name, description, keepSpellTarget = false,
  }: { castingData?: IMonsterSpellcastingData; name?: string; description?: string; keepSpellTarget?: boolean } = {}) {
    const spellOverride: I5eActivitySpell & {
      properties: NonNullable<I5eActivitySpell["properties"]>;
      challenge: NonNullable<I5eActivitySpell["challenge"]>;
    } = {
      uuid: compendiumSpell.uuid,
      properties: [],
      level: null,
      challenge: {
        attack: undefined,
        save: undefined,
        override: false,
      },
      spellbook: true,
    };

    const consumptionOverride: I5eActivityConsumption & { targets: I5eConsumptionTarget[] } = {
      spellSlot: false,
      targets: [],
      scaling: {
        allowed: false,
        max: "",
      },
    };

    const usesOverride: I5eSystemLimitedUses & { recovery: I5eSystemLimitedUsesRecovery[] } = {
      spent: null,
      recovery: [],
      max: "",
    };

    let generateActivityUses = false;
    let generateConsumption = false;

    if (!castingData.concentration || spellData.noConcentration) {
      spellOverride.properties.push("concentration");
    }
    // cast activity properties are the spell properties the cast ignores
    const ignoredComponents = new Set([...castingData.ignoredComponents, ...(spellData.ignoredComponents ?? [])]);
    spellOverride.properties.push(...ignoredComponents);
    if (spellData.level) spellOverride.level = parseInt(spellData.level);

    if (spellData.consumeType || spellData.period) {
      generateConsumption = true;
      consumptionOverride.targets.push({
        type: spellData.consumeType ?? "activityUses",
        value: "1",
        scaling: {},
      });
    }

    if (this.type === "legendary") {
      generateConsumption = true;
      consumptionOverride.targets.push({
        type: "attribute",
        value: "1",
        target: "resources.legact.value",
        scaling: {},
      });
    }

    if (spellData.period) {
      generateActivityUses = true;
      usesOverride.spent = 0;
      usesOverride.max = spellData.quantity ? `${spellData.quantity}` : "1";
      const resetType = DICTIONARY.resets.find((reset) =>
        reset.id == spellData.period,
      )?.value ?? "lr";
      usesOverride.recovery.push({
        period: resetType,
        type: "recoverAll",
      });
    }

    if (castingData.ability
      && castingData.ability !== this.ddbMonster.npc.system.attributes?.spellcasting
    ) {
      spellOverride.ability = castingData.ability;
    }

    // a DC written beside the spell ("Hellish Rebuke (DC 17)") is always written, as the printed
    // Spellcasting DC can differ from the one dnd5e calculates; the feature's only when it differs
    const dc = spellData.dc ?? castingData.dc;
    if (dc
      && (spellData.dc !== undefined || parseInt(String(dc)) !== parseInt(String(this.ddbMonster.spellcasting.spelldc)))
    ) {
      spellOverride.challenge.override = true;
      spellOverride.challenge.save = String(dc);
    }

    const options = {
      spellOverride,
      generateConsumption: generateConsumption,
      generateUses: generateActivityUses,
      usesOverride,
      consumptionOverride,
      // a lair option's text describes the lair action, not who the spell targets
      generateTarget: keepSpellTarget ? false : spellData.targetSelf ?? undefined,
    };

    const activity = this._getCastActivity({
      name: name ?? (spellData.extra ? `${spellData.name} (${spellData.extra})` : spellData.name),
    }, options);
    if (description) activity.data.description = { ...(activity.data.description ?? {}), value: description };

    if (spellData.targetSelf) {
      activity.data.target.override = true;
      activity.data.target.affects.type = "self";
    }

    if (spellData.duration) {
      activity.data.duration = foundry.utils.mergeObject((activity.data.duration ?? {}), spellData.duration);
      activity.data.duration.override = true;
    }

    await this.enricher.customFunction({
      name: spellData.name,
      activity: activity,
    });

    if (!("activation" in this.data.system)) {
      activity.data.activation.override = true;
    }

    activity.img = compendiumSpell.img;

    // console.warn("spell activite", {
    //   activity,
    //   spellData,
    //   compendiumSpell,
    //   options,
    // });


    this.activities.push(activity);
    foundry.utils.setProperty(this.data, `system.activities.${activity.data._id}`, activity.data);

  }

  #getSpellcastingSpells() {
    const html = this.html
      .replace("Illusionbr/&gt; ", "Illusion</p><p> ") // faerie dragon parsing issue
      .replaceAll(/<br>/g, "</p><p>")
      .replaceAll(/<br \/>/g, "</p><p>");

    const dom = utils.htmlToDocumentFragment(html);

    dom.childNodes.forEach((node) => {
      if (node.textContent == "\n") {
        dom.removeChild(node);
      }
    });

    const spells: IDDBParsedMonsterSpell[] = [];

    dom.childNodes.forEach((node) => {
      const spellText = utils.nameString(node.textContent ?? "");
      const trimmedText = spellText.trim();
      const spellData = DDBDescriptions.parseOutMonsterSpells(trimmedText);
      spells.push(...spellData);
    });

    logger.debug(`${this.ddbMonster.name}: ${this.name}: Parsed spellcasting spells`, {
      spells,
    });

    return spells;
  }

  async #retrieveCompendiumSpells(spellNames: string[]) {
    return CompendiumHelper.retrieveCompendiumSpellReferences(spellNames, {
      use2024Spells: this.use2024Spells,
    });
  }


  /**
   * The spell name in a DDB spell tag. Tags can carry an alias after a semicolon ("Melf's Acid
   * Arrow;Acid Arrow") and some books mark concentration with a superscript ("hasteᶜ"); neither
   * belongs in the spell or cast name. A "(1/day)" restriction is kept.
   */
  static spellTagName(name: string): string {
    return name.replace(/;[^(]*/, " ").replace(/\s*ᶜ/g, "").replace(/\s+/g, " ").trim();
  }

  // spell = {
  //   name: "Fireball", //required
  //   level: "5", // optional
  //   extra: null, // extra to append to name string
  //   period: "Day", // reset timeframe
  //   quantity: "2"  // quantity available per period
  //   consumeType: "itemUses",// defaults to activity uses
  //   targetSelf: true,
  //   ignoredComponents: ["material"],
  //   duration: {},
  // }
  async #buildSpellcastingActivities(spells: IMonsterSpellcastingSpell[], { quietMissing = false, nameFromSpell = false, ...castOptions }: {
    castingData?: IMonsterSpellcastingData; name?: string; description?: string; quietMissing?: boolean;
    keepSpellTarget?: boolean; nameFromSpell?: boolean;
  } = {}): Promise<number> {

    // the compendium query matches normalised names, so results are compared the same way
    const lookupName = DDBMonsterFeature.spellTagName;
    const compendiumSpellsIndex: ICompendiumLookup[] = await this.#retrieveCompendiumSpells(spells.map((spell) => lookupName(spell.name)));
    let built = 0;

    for (const spell of spells) {
      const wanted = utils.normalizeString(lookupName(spell.name));
      const entry = compendiumSpellsIndex.find((i) => utils.normalizeString(i.name) === wanted
        || (i.requestedName !== undefined && utils.normalizeString(i.requestedName) === wanted)
        || (i.flags?.ddbimporter?.originalName !== undefined && utils.normalizeString(i.flags.ddbimporter.originalName) === wanted),
      );
      if (!entry) {
        (quietMissing ? logger.warn : logger.error)(`Unable to find spell ${spell.name} for monster: "${this.ddbMonster.name}" (feature: "${this.originalName}"), have you munched spells?`, {
          spell,
          this: this,
          spells,
        });
        continue;
      }
      await this.#getCastSpellActivitySpellData({ ...spell, name: lookupName(spell.name) }, entry, {
        ...castOptions,
        // an option offering several spells names each cast after its spell
        name: nameFromSpell ? entry.name
          : castOptions.name && spells.length > 1 ? `${castOptions.name}: ${entry.name}` : castOptions.name,
      });
      built++;
    }
    return built;
  }

  /**
   * Extract the spells a non-Spellcasting feature casts, e.g. "The archmage casts Fireball, Ice Storm, or
   * Lightning Bolt twice in any combination, using the same spellcasting ability as Spellcasting." The
   * optional `count` group ("twice", "three times", "... in any combination") sits between the spell list
   * and the ability clause so it is not swallowed into the last spell name. A cast count has no home on a
   * dnd5e cast activity; the parent feature's recharge/uses already gate the action.
   */
  getOtherCastSpells(): IMonsterSpellcastingSpell[] {
    // The subject is "The archmage" or a named NPC at a sentence start ("Lord Soth casts Dispel Magic,
    // Hold Person, or Banishment (level 5 version), using Charisma as the spellcasting ability"); a
    // "(spell save DC 15)" may sit before the ability clause, which may say "its" and "modifier".
    const subject = "(?:The (?:.*)|(?:^|(?<=[.!?:]\\s))[A-Z][\\w’'-]+(?: (?:[A-Z][\\w’'-]+|of|the|von|d’[A-Z][\\w’'-]+))*)";
    // "Saidra asks a creature she can see within 60 feet to identify itself and casts Disintegrate
    // targeting the creature, ... using Charisma as the spellcasting ability": a clause may sit
    // between the subject and the cast, and the target after the spell. DDB drops the "s" in places
    // ("Szass Tam cast Blight or Dispel Magic, using ..."), so a bare "cast" reads too unless a modal
    // or "to" governs it ("can cast the following spells")
    const basicRegex = new RegExp(`${subject}(?: [^.]*? and)? (?:casts|(?<!\\b(?:can|can['’]t|cannot|to|could|may|might|would|will|must|not) )cast)(?: the)? (?<spells>.*?)(?<count> (?:twice|thrice|(?:two|three|four|five|\\d+) times)(?: in any combination)?)?(?: spell| cantrip| on that creature| targeting (?:the|that) creature)?(?<self> ?on (?:itself|herself|himself|themselves|themself))?(?: in response to (?:the|that) spell[’']s trigger)?(?: \\((?:spell )?save DC \\d+\\))?,? (?<components>requiring no (?:(?:verbal|somatic|material|spell|spellcasting),? (?:(?:or|and) )?)*components and )?using (?:the (?:same )?spell-?casting ability (?:as|from|in) (?:its )?[^.,(]+|(?<ability>\\w+) as (?:the|its) spell-?casting (?:ability|modifier))`, "i");
    // a bare cast with no ability clause, "The witch casts Misty Step.", "Response: The spellsword casts
    // the Shield spell.": case-sensitive, so only capitalised spell names read ("casts a spell" never does)
    const bareRegex = /(?:^|(?<=[.!?:]\s))(?:The [a-z][\w’' -]*?|[A-Z][\w’'-]+(?: [A-Z][\w’'-]+)*) casts (?:the )?(?<spells>[A-Z][\w’'/-]*(?: [A-Z][\w’'/-]*| of| and| from)*(?:(?:, (?:or )?| or )[A-Z][\w’'/-]*(?: [A-Z][\w’'/-]*| of| and| from)*)*)(?: spell)?\./;
    const basicMatch = this.strippedHtml.match(basicRegex);

    // "uses Spellcasting to cast either Irresistible Dance or Vicious Mockery". A named subject is the
    // monster's own name, or a run of its name words (not a bare title), opening its sentence
    // ("Sammaster uses Spellcasting to cast Blight"), or a Multiattack's "Doan makes three attacks and
    // uses" / "Cho'Rush makes two attacks, then uses"; another creature's cast ("Zorvath watches as
    // Nyssa uses ...", "then Nyssa makes one attack and uses ...") never reads. A reaction's trigger
    // sentence is dropped first, as its cast is the one being reacted to. ", and if the target fails its
    // saving throw" ends the spell list (Twisted Transformation).
    const escapeName = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[’‘']/g, "[’‘']");
    const fullName = (this.ddbMonster?.name ?? "").split("(")[0].replace(/[“”"]/g, "").trim();
    const nameWords = fullName
      .split(/[\s,]+/)
      .map((word) => word.replace(/^[‘]+|[‘.,]+$/g, ""))
      .filter((word) => word.length > 2
        && !(/^(?:the|of|and|von|van|de|one|prince|princess|king|queen|lord|lady|sir|dame|captain|general|duke|duchess|baron|count|countess|master|mistress|elder|high)$/i).test(word))
      .map(escapeName);
    const subjects = [
      ...(fullName ? [escapeName(fullName)] : []),
      ...(nameWords.length > 0 ? [`(?:${nameWords.join("|")})(?: (?:${nameWords.join("|")}))*`] : []),
    ];
    const namedSubject = subjects.length > 0
      ? `|(?:^|(?<=[.!?:]\\s))(?:${subjects.join("|")})(?: makes (?:(?! makes )[^.])*?(?: and|,? then))?`
      : "";
    const useRegex = new RegExp(`(?:The (?:.*)${namedSubject}) uses Spellcasting to cast (?:either )?(?<spells>.*?)(?<self> on (?:itself|herself|himself|themselves|themself))?(?:, and (?:it can|if)\\b|\\.)`, "i");
    const withoutTrigger = this.strippedHtml
      .replace(/\bTrigger:.*?(?:[.!?](?=\s|$)|(?=\b(?:Response|Effect|Failure|Success)\s*(?:[:\u2014\u2013]|-\s)|\n|$))/g, "");
    const useMatch = withoutTrigger.match(useRegex);
    const canCastRegex = /the (?:.*) can cast one of the following spells, (?:.*): (?<spells>.*?)\./i;
    const canCastMatch = this.strippedHtml.match(canCastRegex);

    const lairRegex = /While in its lair, the (?:.*) can cast (?<spells>.*?), (?<components>requiring no (?:(?:verbal|somatic|material|spell|spellcasting),? (?:(?:or|and) )?)*components and )?using the same spellcasting ability as its Spellcasting action./i;
    const lairMatch = this.strippedHtml.match(lairRegex);

    // a 2014 slot-free cast names its spell in lower case: "The keeper casts the command spell,
    // without expending a spell slot."
    // "casts the same spell" names none
    const slotFreeRegex = /\bcasts the (?<spells>(?!same\b)[a-z][\w’' -]*?) spell,? without expending a spell slot\b/;

    const matches = basicMatch ?? useMatch ?? canCastMatch ?? lairMatch ?? this.strippedHtml.match(bareRegex)
      ?? this.strippedHtml.match(slotFreeRegex);
    const spells: IMonsterSpellcastingSpell[] = [];
    const matchGroups = matches?.groups;
    if (!matchGroups) return spells;

    const perUseRegex = /The (?:.*) must finish a (\w+) Rest before using this trait to cast that spell again/i;
    const perUseMatch = this.strippedHtml.match(perUseRegex);

    const names = DDBDescriptions
      // "Polymorph if available" casts Polymorph when it has a use left
      .splitStringByComma(matchGroups.spells.replace(/,? if available\b/gi, "").replace(", or ", ", ").replace(" or ", ", "))
      // "the Invisibility* spell": the asterisk marks a footnote, not the name
      .map((n) => n.replaceAll("*", ""))
      // "cast an at-will spell" or "a spell of her choice" names no spell
      .filter((n) => n.trim() !== "" && !(/^(?:an?|any|one)\s/i).test(n.trim()));
    for (const name of names) {
      // parenthetical qualifiers such as "(level 5 version)" or "(self only)" are parsed the same way
      // as the Spellcasting block path so the compendium lookup sees the bare spell name
      const entry = DDBDescriptions.parseMonsterSpellEntry(name);
      const spell: IMonsterSpellcastingSpell = {
        name: entry.name,
      };

      if (entry.level) spell.level = entry.level;
      if (entry.extra) spell.extra = entry.extra;
      if (entry.targetSelf) spell.targetSelf = true;
      if (entry.duration) spell.duration = entry.duration;
      if (entry.dc) spell.dc = entry.dc;

      if (matchGroups.self) {
        spell.extra = "on itself";
        spell.targetSelf = true;
      }
      if (matchGroups.components) {
        spell.ignoredComponents = DDBDescriptions.monsterIgnoredComponents(matchGroups.components);
      }

      if (matchGroups.ability) {
        spell.ability = matchGroups.ability;
      }

      if (perUseMatch) {
        spell.period = perUseMatch[1].trim();
        spell.quantity = "1";
        spell.consumeType = "activityUses";
      } else if (this.data.system.uses.max) {
        spell.consumeType = "itemUses";
        spell.quantity = "1";
      }
      spells.push(spell);
    }

    spells.push(...this.getReplacementCastSpells(spells));

    logger.verbose(`${this.ddbMonster.name}: ${this.name}: Parsed cast spells`, {
      spells,
      count: matchGroups.count?.trim() ?? null,
    });

    return spells;
  }

  /**
   * Spells a cast feature offers in place of one it already casts, e.g. "It can replace one Fireball
   * with Hold Monster (level 7 version) or Wall of Fire." Each substitute is cast the same way as the
   * spell it replaces: same ability, waived components and uses. Only a replaced name this feature
   * already casts counts, so Multiattack's "replace one attack with a use of Spellcasting to cast X"
   * (whose spell the Spellcasting feature already builds) is left alone.
   */
  getReplacementCastSpells(spells: IMonsterSpellcastingSpell[]): IMonsterSpellcastingSpell[] {
    const replaceRegex = /\b(?:It|He|She|They|The [^.]+?) can replace (?:one|any) (?<replaced>[^.]+?) with (?<spells>[^.]+?)(?:,? if available)?\./gi;
    const known = new Set(spells.map((spell) => spell.name.toLowerCase()));
    const replacements: IMonsterSpellcastingSpell[] = [];

    for (const match of this.strippedHtml.matchAll(replaceRegex)) {
      const groups = match.groups;
      if (!groups) continue;
      const replacedName = groups.replaced.replace(/ spell$/i, "").trim().toLowerCase();
      const replaced = spells.find((spell) => spell.name.toLowerCase() === replacedName);
      if (!replaced) continue;

      const names = DDBDescriptions
        .splitStringByComma(groups.spells.replace(", or ", ", ").replace(" or ", ", "))
        .filter((n) => n.trim() !== "");
      for (const name of names) {
        const entry = DDBDescriptions.parseMonsterSpellEntry(name);
        if (known.has(entry.name.toLowerCase())) continue;
        known.add(entry.name.toLowerCase());

        const spell: IMonsterSpellcastingSpell = { name: entry.name };
        if (entry.level) spell.level = entry.level;
        if (entry.extra) spell.extra = entry.extra;
        if (entry.targetSelf) spell.targetSelf = true;
        if (entry.duration) spell.duration = entry.duration;
        if (entry.dc) spell.dc = entry.dc;
        if (replaced.ignoredComponents) spell.ignoredComponents = [...replaced.ignoredComponents];
        if (replaced.ability) spell.ability = replaced.ability;
        if (replaced.consumeType) spell.consumeType = replaced.consumeType;
        if (replaced.quantity) spell.quantity = replaced.quantity;
        if (replaced.period) spell.period = replaced.period;
        replacements.push(spell);
      }
    }

    return replacements;
  }

  /** A 2024 save block ("Wisdom Saving Throw: DC 17") in a sentence other than the cast's own. */
  get #hasSaveBesideCast(): boolean {
    return this.strippedHtml.split(/(?<=[.!?])\s+/)
      .some((sentence) => !(/\bcasts?\b/i).test(sentence) && (/\b\w+ Saving Throw: DC \d+/i).test(sentence));
  }

  async #buildOtherSpellActivities() {
    const spells = this.getOtherCastSpells();
    if (spells.length > 0) {
      await this.#buildSpellcastingActivities(spells);
    }
  }

  async #handleSpellCasting() {
    if (!this.useCastActivity) return;
    if (this.isBlockSummary) return;
    this.#generateSpellcastingData();

    const spellcastingMatch = this.originalName.startsWith("Spellcasting")
      || this.originalName.startsWith("Innate Spellcasting");

    if (spellcastingMatch) {
      // parsed spells use null for a missing duration; the spellcasting shape wants it absent
      const spells = this.#getSpellcastingSpells()
        .map((spell): IMonsterSpellcastingSpell => ({ ...spell, duration: spell.duration ?? undefined }));
      await this.#buildSpellcastingActivities(spells);
    } else {
      await this.#buildOtherSpellActivities();
    }

    // A save of the feature's own after its cast ("When the disguise ends, ... Wisdom Saving Throw:
    // DC 17") is built beside the cast as the feature's other activities are.
    if (Object.keys(this.data.system.activities).length > 0 && !(!spellcastingMatch && this.#hasSaveBesideCast)) {
      this.ignoreActivityGeneration = true;
      if (spellcastingMatch) {
        this.data.system.uses = {
          spent: null,
          recovery: [],
          max: "",
        };
      }
    }

  }

  flagCleanup() {
    delete this.data.flags.ddbimporter?.defaultAdditionalActivities;
    delete this.data.flags.monsterMunch?.description;
    if (this.stripFlagData) {
      delete this.data.flags.monsterMunch?.actionData;
    }
  }

  async parse() {

    await this.enricher.init();

    this.#generateActionData();
    switch (this.type) {
      case "action":
      case "mythic":
      case "reaction":
      case "bonus":
        this.#buildAction();
        break;
      case "lair":
        this.#buildLair();
        break;
      case "legendary":
        this.#buildLegendary();
        break;
      case "villain":
        this.#buildVillain();
        break;
      case "special":
        this.#buildSpecial();
        break;
      default:
        logger.error(`Unknown action parsing type ${this.type}`, { DDBFeature: this });
        throw new Error(`Unknown action parsing type ${this.type}`);
    }

    // A feature with limited uses of its own spends one when used. Recharge sets this where its
    // uses are read; "(1/Day)" and "Recharges after a Short or Long Rest" give the item uses but
    // no consumption of their own, so it is added here. Every activity of the feature spends from the
    // same pool, which is also what a conditional weapon attack wants in either mode. An at-will
    // feature has no uses and must not acquire a target; Legendary Resistance and a legendary
    // action's cost already carry their own.
    if (this.data.system.uses?.max && !this.actionData.consumptionValue
      && this.actionData.consumptionTargets.length === 0) {
      this.actionData.consumptionValue = "1";
    }

    if (!this.actionCopy && !this.isBlockSummary) {
      await this.#handleSpellCasting();
      this.#generateMultiSaveActivities();
      await this._generateActivity({ name: this.#primaryActivityName }, this.#primaryActivityOptions);
      this.#addHealAdditionalActivities();
      this.#queueDamageModes();
      this.#queueNaturalWeaponAlternative();
      this.#queueRecurringDamage();
      this.#queueMissDamage();
      this.#queueDamageDealtDrains();
      this.#queueReleaseChecks();
      this.#queueLairOptionUtilities();
      await this.#buildLairCastOptions();
      if (this.enricher.addAutoAdditionalActivities) {
        await this._generateAdditionalActivities();
      }
      await this.enricher.addAdditionalActivities(this);
      this.#warnUnbuiltRecurringDamage();
      this._generateEffects();
      this._markOwnMagic();
    }

    foundry.utils.setProperty(this.data, "flags.monsterMunch.actionData.damage", this.actionData.damage);
    foundry.utils.setProperty(this.data, "flags.monsterMunch.actionData.damageParts", this.actionData.damageParts);
    foundry.utils.setProperty(this.data, "flags.monsterMunch.actionData.baseAbility", this.actionData.baseAbility);
    foundry.utils.setProperty(this.data, "flags.monsterMunch.actionData.toHit", this.toHit);
    foundry.utils.setProperty(this.data, "flags.monsterMunch.actionData.proficient", this.actionData.proficient);
    foundry.utils.setProperty(this.data, "flags.monsterMunch.actionData.extraAttackBonus", this.actionData.extraAttackBonus);

    if (this.levelBonus) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.levelBonus", true);
    }
    if (this.profBonus) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.profBonus", true);
    }
    await this.#generateDescription();

    await this.enricher.addDocumentAdvancements();
    await this.enricher.addDocumentOverride();
    this.data.system.identifier = utils.referenceNameString(this.data.name.toLowerCase());

    this.flagCleanup();

    await this.enricher.cleanup();

    logger.debug(`Parsed Feature ${this.name} for ${this.ddbMonster.name}`, { feature: this });

  }

}
