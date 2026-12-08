import logger from "../../../lib/Logger";
import utils from "../../../lib/Utils";
import AutoEffects from "./AutoEffects";
import ChangeHelper from "./ChangeHelper";
import SystemHelpers from "../../../lib/SystemHelpers";
import MidiEffects from "./MidiEffects";
import RestrictionRules from "./RestrictionRules";
import DDBModifiers from "../../lib/DDBModifiers";
import ProficiencyFinder from "../../lib/ProficiencyFinder";
import DDBDataUtils from "../../lib/DDBDataUtils";
import { DICTIONARY } from "../../../config/_module";
import { isEqual } from "../../../../vendor/lowdash/_module.mjs";
import { applyDaeSpecialDurations, applyNativeExpiry } from "./EffectExpiryHelpers";

// DAE's turn and combat expiries are left out: core dnd5e expiry handles those
export const DAE_SPECIAL_DURATIONS = [
  // Attack/Action triggers
  "1Action",
  "1Attack",
  "1Attack:mwak",
  "1Attack:rwak",
  "1Attack:msak",
  "1Attack:rsak",
  "1Reaction",
  "1Save",
  "1Spell",
  // Condition triggers
  "isAttacked",
  "isDamaged",
  "DamageDealt",
  "isSave",
  // midi-qol registers these with DAE: the creature makes an ability check, or any skill check
  "isCheck",
  "isSkill",
  "isInitiative",
  "Initiative",
  // Skill check triggers
  "isSkill.acr",
  "isSkill.ath",
  "isSkill.his",
  "isSkill.ins",
  "isSkill.inv",
  "isSkill.itm",
  "isSkill.per",
  "isSkill.prf",
  "isSkill.ste",
  // attacked
  "1Hit",
  "1Hit:mwak",
  "1Hit:rwak",
  "1Hit:msak",
  "1Hit:rsak",
] as const;

// restrictions that only describe carrying the item, which a transferred effect already implies
const BASE_RESTRICTIONS = [
  "",
  null,
  "While holding the staff",
  "While the weapon is on your person",
  "While the sword is on your person",
];

const AC_RESTRICTIONS = BASE_RESTRICTIONS.concat([
  "while wearing heavy armor",
  "while not wearing heavy armor",
]);

type TEffectGeneratorType = "item" | "feature" | "infusion" | "equipment" | "feat" | "spell";

interface IEffectGenerator {
  ddb: IDDBData;
  character: I5eActorData;
  ddbItem: IDDBInventoryItem | IDDBClassFeature | IDDBBackground | IDDBRacialTrait | IDDBFeat;
  document: I5eFeatureItem | I5eInventoryItem | I5eBackgroundItem | I5eRaceItem;
  isCompendiumItem?: boolean;
  labelOverride?: string | null;
  labelSuffix?: string;
  type: TEffectGeneratorType;
  description?: string;
  /** Change keys the document's enricher effects already set (see enricherReplacedKeys). */
  replacedChangeKeys?: string[];
}

// DDB's restriction on the Holy Avenger's save advantage, which is the aura its enricher places
const HOLY_AVENGER_SAVE_RESTRICTION
  = "Against spells and magical effects within 10 ft. (or 30 ft. at level 17+) while holding the Holy Avenger";

// the 2024 Staff of the Magi's save advantage, against spells only
const ITEM_SPELLS_ONLY_SAVE_RESTRICTION = "Against spells while holding the staff";

export default class EffectGenerator {
  // assigned by _generateDataStub() at the end of the constructor
  effect!: TAutoEffect;
  ddb: IDDBData;
  character: I5eActorData;
  document: I5eFeatureItem | I5eInventoryItem | I5eBackgroundItem | I5eRaceItem;
  proficiencyFinder: ProficiencyFinder;
  ddbItem: IDDBInventoryItem | IDDBClassFeature | IDDBBackground | IDDBRacialTrait | IDDBFeat;
  description: string;
  labelSuffix: string;
  labelOverride: string | null;
  isCompendiumItem: boolean;
  type: TEffectGeneratorType;
  grantedModifiers: IDDBModifier[];
  /** Save modifiers restricted to concentration, routed to `attributes.concentration.roll`. */
  concentrationModifiers: IDDBModifier[];
  noGenerate: boolean;
  replacedChangeKeys: string[];

  _generateDataStub() {
    this.effect = AutoEffects.BaseEffect(this.document, `${this.label} ${this.labelSuffix}`.trim());
    this.effect.description = this.description;
    foundry.utils.setProperty(this.effect, "flags.ddbimporter.passive", true);
  }

  get label() {
    const labelAdjustment = foundry.utils.getProperty(this.document, "flags.ddbimporter.effectLabelOverride");
    if (labelAdjustment) {
      return labelAdjustment;
    } else if (this.type == "infusion") {
      return `${this.document.name} - Infusion`;
    } else {
      return this.labelOverride ?? `${this.document.name}`;
    }
  }

  constructor({
    ddb, character, ddbItem, document, isCompendiumItem, labelOverride, labelSuffix = "", type, description = "",
    replacedChangeKeys = [],
  }: IEffectGenerator) {
    this.ddb = ddb;
    this.type = type;
    this.replacedChangeKeys = replacedChangeKeys;
    this.character = character;
    this.ddbItem = ddbItem;
    this.document = document;
    this.isCompendiumItem = isCompendiumItem ?? false;
    this.labelOverride = labelOverride ?? null;
    this.labelSuffix = labelSuffix;
    this.description = description;

    if (!this.document.effects) {
      this.document.effects = [];
    }

    this.proficiencyFinder = new ProficiencyFinder({ ddb: this.isCompendiumItem ? null : this.ddb, excludeCustom: true });
    this.grantedModifiers = ddbItem.definition && "grantedModifiers" in ddbItem.definition
      ? EffectGenerator.withoutHoardStageTags(ddbItem.definition.grantedModifiers)
      : [];

    if (this.grantedModifiers && type === "item") {
      // A weapon bakes its own damage modifiers into its damage parts (DDBItem), so they must not
      // become effect changes as well. Other items cannot: Bracers of Archery is equipment whose
      // damage modifiers name a weapon, and those only reach the actor as a weapon-scoped rule.
      const isWeapon = this.document.type === "weapon";
      // the weapon's own attack bonus and extra die are its magical bonus and damage (DDBItem)
      const ownAttack = isWeapon && !this.grantedModifiers.some((modifier) => modifier.type === "bonus" && modifier.subType === "magic")
        ? EffectGenerator.ownWeaponAttackModifiers(this.grantedModifiers).modifiers
        : [];
      this.grantedModifiers = this.grantedModifiers.filter((modifier) => !ownAttack.includes(modifier));
      this.grantedModifiers = this.grantedModifiers.filter((modifier) =>
        modifier.subType !== null
        && (modifier.type !== "damage"
          || (!isWeapon && EffectGenerator.weaponBaseItemForSubType(modifier.subType) !== null)),
      );
    }

    // Concentration-restricted save modifiers have a native home (attributes.concentration.roll)
    // and must stay out of the plain save paths, which would flatten them onto every Con save.
    this.concentrationModifiers = (this.grantedModifiers ?? []).filter((modifier) =>
      RestrictionRules.isConcentration(modifier.restriction)
      && ["saving-throws", "constitution-saving-throws"].includes(modifier.subType ?? ""),
    );
    if (this.concentrationModifiers.length > 0) {
      this.grantedModifiers = this.grantedModifiers.filter((modifier) => !this.concentrationModifiers.includes(modifier));
    }

    this.noGenerate = (!this.grantedModifiers || this.grantedModifiers.length === 0) && this.concentrationModifiers.length === 0;

    this._generateDataStub();
  }

  changeAdded = {
    bonus: {},
  };

  _addAddBonusChanges(modifiers: IDDBModifier[], type: TDDBModifierType, key: string) {
    // const bonus = DDBModifiers.filterModifiersOld(modifiers, "bonus", type).reduce((a, b) => a + b.value, 0);
    const bonus = DDBModifiers.getValueFromModifiers(modifiers, this.document.name, type, "bonus");
    if (bonus) {
      logger.debug(`Generating ${type} bonus for ${this.document.name}`, bonus);
      (this.changeAdded.bonus as Record<string, any>)[key] = true;
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(`+ ${bonus}`, 18, key));
    }
  }

  _addCustomChange(modifiers: IDDBModifier[], type: TDDBModifierType, key: string, extra = "") {
    const bonus = DDBModifiers.filterModifiersOld(modifiers, "bonus", type).reduce((a, b) => a + parseInt(String(b.value)), 0);
    if (bonus !== 0) {
      logger.debug(`Generating ${type} bonus for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.customChange(`${bonus}${(extra) ? extra : ""}`, 18, key));
    }
  }

  _addLanguages() {
    const languages = this.proficiencyFinder.getLanguagesFromModifiers(this.grantedModifiers);

    languages.value?.forEach((prof) => {
      logger.debug(`Generating language ${prof} for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(prof, 0, "system.traits.languages.value"));
    });
    if (languages.custom) {
      logger.debug(`Generating language ${languages.custom} for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(languages.custom, 0, "system.traits.languages.custom"));
    }
    const telepathy = languages.communication?.telepathy?.value;
    if (telepathy) {
      this.effect.system.changes.push(ChangeHelper.upgradeChange(`${telepathy}`, 20, "system.traits.languages.communication.telepathy.value"));
    }
  }

  _addGlobalSavingBonusEffect() {
    const type: TDDBModifierType = "saving-throws";
    const key = "system.rolls.ability.save.bonus";
    const changes: IActiveEffectChangeData[] = [];
    const regularBonuses = this.grantedModifiers.filter((mod) => !mod.bonusTypes?.includes(2));
    const customBonuses = this.grantedModifiers.filter((mod) => mod.bonusTypes?.includes(2));

    if (customBonuses.length > 0) {
      this._addAddBonusChanges(customBonuses, type, key);
    }

    const regularModifiers = DDBModifiers.filterModifiersOld(regularBonuses, "bonus", type, BASE_RESTRICTIONS);

    if (regularModifiers.length > 0) {
      logger.debug(`Generating ${type} bonus for ${this.document.name}`);
      let bonuses = "";
      regularModifiers.forEach((modifier) => {
        const bonusParse = DDBModifiers.extractModifierValue(modifier);
        if (bonuses !== "") bonuses += " + ";
        bonuses += bonusParse;
      });
      if (bonuses === "") bonuses = "0";
      changes.push(ChangeHelper.addChange(bonuses, 20, key));
      logger.debug(`Changes for ${type} bonus for ${this.document.name}`, changes);
    }

    this.effect.system.changes.push(...changes);

  }

  _getGenericConditionAffectData(condition: TDDBDamageConditionType, typeId: number, forceNoMidi = false) {
    return AutoEffects.getGenericConditionAffectData(this.grantedModifiers, condition, typeId, forceNoMidi);
  }

  _addDamageConditions() {

    const damageImmunityData = this._getGenericConditionAffectData("immunity", 2);
    const damageResistanceData = this._getGenericConditionAffectData("resistance", 1);
    const damageVulnerabilityData = this._getGenericConditionAffectData("vulnerability", 3);

    damageImmunityData.forEach((data) => {
      if (data.value) {
        for (const damageType of data.value) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(damageType, 1, "system.traits.di.value"));
        }
      }
      if (!Array.isArray(data.value)) {
        logger.error(`No damage types found for immunity modifier on ${this.document.name}`, data);
      }
      if (data.bypasses) {
        for (const bypass of data.bypasses) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bypass, 1, "system.traits.di.bypasses"));
        }
      }
    });
    damageResistanceData.forEach((data) => {
      if (data.value) {
        for (const damageType of data.value) {
          this.effect.system.changes.push(ChangeHelper.damageResistanceChange(damageType, 1));
        }
      }
      if (!Array.isArray(data.value)) {
        logger.error(`No damage types found for resistance modifier on ${this.document.name}`, data);
      }
      if (data.bypasses) {
        for (const bypass of data.bypasses) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bypass, 1, "system.traits.dr.bypasses"));
        }
      }
    });
    damageVulnerabilityData.forEach((data) => {
      if (data.value) {
        for (const damageType of data.value) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(damageType, 1, "system.traits.dv.value"));
        }
      }
      if (!Array.isArray(data.value)) {
        logger.error(`No damage types found for vulnerability modifier on ${this.document.name}`, data);
      }
      if (data.bypasses) {
        for (const bypass of data.bypasses) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bypass, 1, "system.traits.dv.bypasses"));
        }
      }
    });

    const conditionImmunityData = this._getGenericConditionAffectData("immunity", 4);

    conditionImmunityData.forEach((data) => {
      if (data.value) {
        for (const condition of data.value) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(condition, 1, "system.traits.ci.value"));
        }
      }
      if (!Array.isArray(data.value)) {
        logger.error(`No conditions found for immunity modifier on ${this.document.name}`, data);
      }
      if (data.bypasses) {
        for (const bypass of data.bypasses) {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bypass, 1, "system.traits.ci.bypasses"));
        }
      }
    });

    // system.traits.di.all
    const allDamageImmunity = DDBModifiers.filterModifiersOld(this.grantedModifiers, "immunity", "all");
    if (allDamageImmunity?.length > 0) {
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange("ALL", 1, "system.traits.di.value"));
    }
  }

  /**
   * "Any critical hit against you becomes a normal hit" (Adamantine and Mizzium armour). dnd5e has no
   * native rule for it, so it is only emitted for midi-qol and, on items, AC5e.
   */
  _addCriticalHitImmunities() {
    const result = DDBModifiers.filterModifiersOld(this.grantedModifiers, "immunity", "critical-hits");
    if (result.length === 0) return;
    logger.debug(`Generating critical hit immunity for ${this.document.name}`);
    if (game.modules.get("midi-qol")?.active) {
      this.effect.system.changes.push(ChangeHelper.customChange(1, 1, "flags.midi-qol.grants.noCritical.all"));
    }
    // items only: feature enrichers that need it carry their own AC5e change (Juggernaut Plating)
    if (this.type === "item" && AutoEffects.effectModules().ac5eInstalled) {
      this.effect.system.changes.push(
        ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.noCritical"),
      );
    }
  }

  _addAbilityAdvantageEffect(subType: string, type: "check" | "save", mode = "advantage") {
    const bonuses = DDBModifiers.filterModifiersOld(this.grantedModifiers, mode, subType);

    const modifier = mode === "advantage" ? ChangeHelper.ADVANTAGE : ChangeHelper.DISADVANTAGE;

    if (bonuses.length > 0) {
      const ability = DICTIONARY.actor.abilities.find((ability) => ability.long === subType.split("-")[0])?.value;
      if (!ability) {
        logger.warn(`Unable to determine ability for "${subType}", skipping ${type} ${mode} effect for ${this.document.name}`);
        return;
      }
      logger.debug(`Generating ${subType} ${type} ${mode} for ${this.document.name}`);
      const change = type === "check"
        ? ChangeHelper.abilityCheckRollModeChange(ability, modifier, 8)
        : ChangeHelper.abilitySaveRollModeChange(ability, modifier, 8);
      this.effect.system.changes.push(change);
    }
  }

  _addStatSetEffect(subType: string) {
    const bonuses = this.grantedModifiers.filter((modifier) => modifier.type === "set" && modifier.subType === subType);

    if (bonuses.length > 0) {
      const ability = DICTIONARY.actor.abilities.find((ability) => ability.long === subType.split("-")[0])?.value;
      if (!ability) {
        logger.warn(`Unable to determine ability for "${subType}", skipping stat set effect for ${this.document.name}`);
        return;
      }
      bonuses.forEach((bonus) => {
        logger.debug(`Generating ${subType} stat set for ${this.document.name}`);
        this.effect.system.changes.push(ChangeHelper.upgradeChange(String(bonus.value), 3, `system.abilities.${ability}.value`));
      });
    }
  }

  static HOARD_STAGE_TAG = /\s*\((?:Slumbering|Stirring|Wakened|Ascendant)\)\s*$/i;

  /**
   * Fizban's hoard items (Scaled Ornament, Dragon-Touched Focus, Dragon's Wrath Weapon) tag each
   * modifier's restriction with the stage that grants it ("(Stirring)", "can hover (Ascendant)").
   * DDB ships one record per stage, each carrying only the modifiers that stage has reached, so the
   * tag is not a condition; left in place, every restriction filter drops the modifier. Copies are
   * returned so the source definition keeps its text.
   */
  static withoutHoardStageTags(modifiers: IDDBModifier[] | null | undefined): IDDBModifier[] {
    return (modifiers ?? []).map((modifier) => {
      if (!modifier.restriction || !EffectGenerator.HOARD_STAGE_TAG.test(modifier.restriction)) return modifier;
      return { ...modifier, restriction: modifier.restriction.replace(EffectGenerator.HOARD_STAGE_TAG, "") };
    });
  }

  // CONFIG.DND5E.maxAbilityScore, read as a constant so compendium munches do not depend on world config
  static STANDARD_ABILITY_MAXIMUM = 20;

  /**
   * An "ability-score-maximum" modifier's value as an increase. DDB mostly ships the increase
   * (Manuals +10, i.e. up to 30), but the legacy Book of Exalted Deeds ships its absolute ceiling
   * (24); a value above the standard maximum can only be the latter.
   */
  static statMaximumIncrease(modifier: IDDBBaseModifier): number {
    const value = Number(modifier.value) || 0;
    return value > EffectGenerator.STANDARD_ABILITY_MAXIMUM ? value - EffectGenerator.STANDARD_ABILITY_MAXIMUM : value;
  }

  /** Total this document adds to one ability's score maximum (Manuals and Tomes raise it with the score). */
  _statMaximumBonus(statId: number): number {
    return this.grantedModifiers
      .filter((modifier) =>
        modifier.type === "bonus"
        && modifier.subType === "ability-score-maximum"
        && modifier.statId === statId,
      )
      .reduce((total, modifier) => total + EffectGenerator.statMaximumIncrease(modifier), 0);
  }

  /**
   * The ceiling for one ability score bonus. DDB has no field for it: the item's own limit is
   * written in the modifier's restriction text ("to a maximum of 24", "Can exceed 20, but not 30").
   * Without one, it is the standard maximum plus whatever this document adds to the score maximum.
   * `@abilities.x.max` is not usable as the limit, it is null until derived data unless the actor sets it.
   */
  _statBonusCeiling(bonus: IDDBBaseModifier, statId: number): number {
    const restriction = bonus.restriction ?? "";
    const written = restriction.match(/maximum of\s*(\d+)/i) ?? restriction.match(/\bnot\s*(\d+)/i);
    if (written) return Number(written[1]);
    return EffectGenerator.STANDARD_ABILITY_MAXIMUM + this._statMaximumBonus(statId);
  }

  /** The floor a score penalty stops at, from restriction text such as "Curse. (minimum of 7)"; null when unstated. */
  static statBonusFloor(bonus: IDDBBaseModifier): number | null {
    const written = (bonus.restriction ?? "").match(/minimum of\s*(\d+)/i);
    return written ? Number(written[1]) : null;
  }

  _addStatMaximumEffect(subType: string) {
    const ability = DICTIONARY.actor.abilities.find((ability) => ability.long === subType);
    if (!ability) {
      logger.warn(`Unable to determine ability for "${subType}", skipping stat maximum effect for ${this.document.name}`);
      return;
    }
    const bonuses = this.grantedModifiers.filter((modifier) =>
      modifier.type === "bonus"
      && modifier.subType === "ability-score-maximum"
      && modifier.statId === ability.id,
    );

    if (bonuses.length > 0) {
      logger.debug(`Generating ${subType} stat max for ${this.document.name}`);
      // an upgrade to the raised maximum, not an add: the maximum is null on an actor until derived data (an add
      // would leave it at the bonus alone), and a DDB import already counts the bonus in the maximum it sets
      const increase = bonuses.reduce((total, bonus) => total + EffectGenerator.statMaximumIncrease(bonus), 0);
      this.effect.system.changes.push(ChangeHelper.upgradeChange(String(EffectGenerator.STANDARD_ABILITY_MAXIMUM + increase), 3, `system.abilities.${ability.value}.max`));
    }
  }

  _addStatChanges() {
    const stats: T5eAbilityLongNames[] = ["strength", "dexterity", "constitution", "wisdom", "intelligence", "charisma"];
    stats.forEach((stat) => {
      const ability = DICTIONARY.actor.abilities.find((ab) => ab.long === stat);
      this._addStatSetEffect(`${stat}-score`);
      this._addStatMaximumEffect(stat);
      this._addAbilityAdvantageEffect(`${stat}-saving-throws`, "save", "advantage");
      this._addAbilityAdvantageEffect(`${stat}-ability-checks`, "check", "advantage");
      this._addAbilityAdvantageEffect(`${stat}-saving-throws`, "save", "disadvantage");
      this._addAbilityAdvantageEffect(`${stat}-ability-checks`, "check", "disadvantage");
      if (!ability) {
        logger.warn(`Unable to determine ability for "${stat}", skipping stat bonus changes for ${this.document.name}`);
        return;
      }
      this._addAddBonusChanges(this.grantedModifiers, `${stat}-saving-throws`, `system.abilities.${ability.value}.save.roll.bonus`);
      this._addAddBonusChanges(this.grantedModifiers, `${stat}-ability-checks`, `system.abilities.${ability.value}.check.roll.bonus`);
    });
  }

  _addStatBonusEffect(subType: string) {
    const bonuses = this.grantedModifiers.filter((modifier) =>
      (modifier.type === "bonus" || modifier.type === "stacking-bonus")
      && modifier.subType === subType);

    if (bonuses.length > 0) {
      bonuses.forEach((bonus) => {
        logger.debug(`Generating ${subType} stat bonus for ${this.document.name}`);
        const ability = DICTIONARY.actor.abilities.find((ability) => ability.long === subType.split("-")[0]);
        if (!ability) {
          logger.warn(`Unable to determine ability for "${subType}", skipping stat bonus effect for ${this.document.name}`);
          return;
        }

        // Score changes from text run in this order: bonuses and plain penalties (1), floored penalties (2), so
        // a floor applies to the total, then an item that sets the score (an upgrade at 3), which wins only when
        // higher. DDB's stacking bonus adds to whatever the score is, a set score included (the Hammer of
        // Thunderbolts' +4 over Gauntlets of Ogre Power or a Belt of Giant Strength), so it runs after the set.
        const priority = bonus.type === "stacking-bonus" ? 5 : 1;
        if (Number(bonus.value) > 0) {
          // dnd5e 6 clamps the add natively
          const limit = this._statBonusCeiling(bonus, ability.id);
          this.effect.system.changes.push(ChangeHelper.clampedAddChange(String(bonus.value), limit, priority, `system.abilities.${ability.value}.value`));
        } else {
          const floor = EffectGenerator.statBonusFloor(bonus);
          const change = floor === null
            ? ChangeHelper.signedAddChange(String(bonus.value), priority, `system.abilities.${ability.value}.value`)
            : ChangeHelper.clampedSubtractChange(String(bonus.value), floor, bonus.type === "stacking-bonus" ? 5 : 2, `system.abilities.${ability.value}.value`);
          this.effect.system.changes.push(change);
        }
      });
    }
  }

  _addStatBonuses() {
    [
      "strength-score",
      "dexterity-score",
      "constitution-score",
      "wisdom-score",
      "intelligence-score",
      "charisma-score",
    ].forEach((stat) => {
      this._addStatBonusEffect(stat);
    });
  }

  /** A restriction that limits a modifier to so many uses: "1/day", "2/Long Rest", "once per day". */
  static isLimitedUseRestriction(restriction: string | null | undefined): boolean {
    return (/\b\d+\s*\/\s*(?:day|long rest|short rest|dawn)\b|\bonce per (?:day|long rest|short rest)\b/i).test(restriction ?? "");
  }

  _addSenseBonus() {
    const senses = ["darkvision", "blindsight", "tremorsense", "truesight"];

    // DDB can send a sense with a null value and the range only in the restriction text
    // ("Within the Range of Aura of Protection"); those are left to the feature's enricher
    senses.forEach((sense) => {
      // 2024 Devil's Sight arrives as its own subType; it is darkvision that also sees through
      // magical darkness, which dnd5e has no sense for
      // a sense the restriction limits to so many uses ("1/day": a dragon mask's blindsight for 5
      // minutes) is the item's activity, not a constant sense
      const base = this.grantedModifiers
        .filter((modifier) => modifier.type === "set-base"
          && (modifier.subType === sense || (sense === "darkvision" && modifier.subType === "devils-sight"))
          && !EffectGenerator.isLimitedUseRestriction(modifier.restriction))
        .map((mod) => parseInt(String(mod.value)))
        .filter((value) => Number.isFinite(value));
      if (base.length > 0) {
        logger.debug(`Generating ${sense} base for ${this.document.name}`);
        this.effect.system.changes.push(ChangeHelper.upgradeChange(Math.max(...base), 10, `system.attributes.senses.ranges.${sense}`));
      }
      const bonus = this.grantedModifiers
        .filter((modifier) => modifier.type === "sense" && modifier.subType === sense)
        .map((mod) => parseInt(String(mod.value)))
        .filter((value) => Number.isFinite(value))
        .reduce((a, b) => a + b, 0);
      if (bonus > 0) {
        logger.debug(`Generating ${sense} bonus for ${this.document.name}`);
        this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonus, 20, `system.attributes.senses.ranges.${sense}`));
      }
    });
  }

  _addProficiencyBonus() {
    const bonus = DDBModifiers.filterModifiersOld(this.grantedModifiers, "bonus", "proficiency-bonus").reduce((a, b) => a + parseInt(String(b.value)), 0);
    if (bonus) {
      logger.debug(`Generating proficiency bonus for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonus, 0, "system.attributes.prof"));
    }
  }

  _addSetSpeedEffect(subType: string) {
    const bonuses = this.grantedModifiers.filter((modifier) => modifier.type === "set" && modifier.subType === subType);

    // "Equal to Walking Speed"
    if (bonuses.length > 0) {
      bonuses.forEach((bonus) => {
        logger.debug(`Generating ${subType} speed set for ${this.document.name}`);
        const innate = subType.split("-").slice(-1)[0];
        const speedEntry = DICTIONARY.actor.speeds.find((s) => s.innate === innate);
        if (!speedEntry) {
          logger.warn(`Unable to determine speed type for "${subType}", skipping speed set effect for ${this.document.name}`);
          return;
        }
        const speedType = speedEntry.type;
        // current assumption if no speed provided, set to walking speed
        const speed = bonus.value ? bonus.value : "@attributes.movement.speeds.walk";
        this.effect.system.changes.push(ChangeHelper.upgradeChange(speed, 5, `system.attributes.movement.speeds.${speedType}`));
        // DDB has no hover modifier; it only says so in the fly speed's restriction ("Can also hover")
        if (speedType === "fly" && (/\bhover/i).test(bonus.restriction ?? "")) {
          this.effect.system.changes.push(ChangeHelper.overrideChange("true", 5, "system.attributes.movement.hover"));
        }
      });
    }
  }

  _addSetSpeeds() {
    [
      "innate-speed-walking",
      "innate-speed-climbing",
      "innate-speed-swimming",
      "innate-speed-flying",
      "innate-speed-burrowing",
      "speed-walking",
      "speed-climbing",
      "speed-swimming",
      "speed-flying",
      "speed-burrowing",
    ].forEach((speedSet) => {
      this._addSetSpeedEffect(speedSet);
    });

  }

  _addSpellAttackBonuses() {
    this._addAddBonusChanges(this.grantedModifiers, "spell-attacks", "system.rolls.attack.msak.bonus");
    this._addAddBonusChanges(this.grantedModifiers, "melee-spell-attacks", "system.rolls.attack.msak.bonus");
    this._addAddBonusChanges(this.grantedModifiers, "spell-attacks", "system.rolls.attack.rsak.bonus");
    this._addAddBonusChanges(this.grantedModifiers, "ranged-spell-attacks", "system.rolls.attack.rsak.bonus");
    for (const type of ["wizard", "sorcerer", "warlock", "druid", "cleric", "artificer", "ranger"] as TDDBClassModifierNames[]) {
      if (!(this.changeAdded.bonus as Record<string, any>)["system.rolls.attack.msak.bonus"]) {
        this._addAddBonusChanges(this.grantedModifiers, `${type}-spell-attacks`, "system.rolls.attack.msak.bonus");
      }
      if (!(this.changeAdded.bonus as Record<string, any>)["system.rolls.attack.rsak.bonus"]) {
        this._addAddBonusChanges(this.grantedModifiers, `${type}-spell-attacks`, "system.rolls.attack.rsak.bonus");
      }
      if (!(this.changeAdded.bonus as Record<string, any>)["system.bonuses.spell.dc"]) {
        this._addAddBonusChanges(this.grantedModifiers, `${type}-spell-save-dc`, "system.bonuses.spell.dc");
      }
    }

    this._addAddBonusChanges(this.grantedModifiers, "spell-save-dc", "system.bonuses.spell.dc");
    // "Spell Group - Healing" is Disciple of Life's "2 + the spell's level". The rule value
    // rides into the heal roll as the @ruleBonus part; dnd5e resolves nested references in it
    // (recursive formula replacement, dnd5e #7354), so @item.level reads the CAST level (base
    // plus upcast, SpellData#getRollData). The levelled-spell gate is RAW ("a spell of 1st level
    // or higher") and also keeps @item.level off potions and features, whose roll data has no
    // item.level to substitute. In conditions item is the rolled spell, not this feature (dnd5e
    // 6.0.2, #7450), and the value formula resolves against the roll's own data.
    const healingBonus = DDBModifiers
      .filterModifiersOld(this.grantedModifiers, "bonus", "spell-group-healing")
      .reduce((a, b) => a + parseInt(String(b.value)), 0);
    if (healingBonus !== 0) {
      this.effect.system.changes.push(
        ChangeHelper.healingBonusChange(`${healingBonus} + @item.level`, 18, ChangeHelper.LEVELLED_SPELL_FILTER),
      );
    }
  }

  _addSkillProficiencies() {
    DICTIONARY.actor.skills.forEach((skill) => {
      const prof = this.proficiencyFinder.getSkillProficiency(skill, this.grantedModifiers);
      if (prof) {
        this.effect.system.changes.push(ChangeHelper.upgradeChange(prof, 9, `system.skills.${skill.name}.value`));
      }
    });
  }

  _addProficiencies() {

    const proficiencies = this.grantedModifiers
      .filter((mod) => mod.type === "proficiency")
      .map((mod) => {
        return { name: mod.friendlySubtypeName };
      });

    this._addSkillProficiencies();
    const toolProf = this.proficiencyFinder.getToolProficiencies(proficiencies);
    const weaponProf = this.proficiencyFinder.getWeaponProficiencies(proficiencies);
    const armorProf = this.proficiencyFinder.getArmorProficiencies(proficiencies);

    for (const [key, value] of Object.entries(toolProf)) {
      logger.debug(`Generating tool proficiencies for ${this.document.name}`);
      // dnd5e builds a complete tool entry (roll included) when a non-custom change targets a tool the
      // actor lacks, and turns an upgrade of a missing value into an override. Custom changes skip
      // that and fall to module hooks: DAE's builds an entry with no roll, which makes prepareTools
      // throw and aborts the rest of the actor's preparation.
      // The modifier grants the tool, so it is at least proficiency; a munch has no character
      // modifiers to read and the finder reports 0.
      const level = Math.max(Number(value.value) || 0, 1);
      this.effect.system.changes.push(ChangeHelper.upgradeChange(level, 8, `system.tools.${key}.value`));
      this.effect.system.changes.push(ChangeHelper.overrideChange(`${value.ability}`, 8, `system.tools.${key}.ability`));
    }
    weaponProf.value?.forEach((prof) => {
      logger.debug(`Generating weapon proficiencies for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(prof, 8, "system.traits.weaponProf.value"));
    });
    armorProf.value?.forEach((prof) => {
      logger.debug(`Generating armor proficiencies for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(prof, 8, "system.traits.armorProf.value"));
    });
    if (weaponProf.custom) {
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(weaponProf.custom, 8, "system.traits.weaponProf.custom"));
    }
    if (armorProf.custom) {
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(armorProf.custom, 8, "system.traits.armorProf.custom"));
    }
  }

  _addHPEffect() {
    // HP per level
    DDBModifiers.filterModifiersOld(this.grantedModifiers, "bonus", "hit-points-per-level").forEach((bonus) => {
      if (bonus.value === null || bonus.value === undefined) return;
      const cls = DDBDataUtils.findClassByFeatureId(this.ddb, bonus.componentId);
      if (cls) {
        logger.debug(`Generating HP Per Level effects for ${this.document.name} for class ${cls.definition.name}`);
        this.effect.system.changes.push(ChangeHelper.unsignedAddChange(`${bonus.value} * @classes.${cls.definition.name.toLowerCase()}.levels`, 14, "system.attributes.hp.bonuses.overall"));
      } else {
        logger.debug(`Generating HP Per Level effects for ${this.document.name} for all levels`);
        this.effect.system.changes.push(ChangeHelper.unsignedAddChange(String(bonus.value), 14, "system.attributes.hp.bonuses.level"));
      }
    });

    // DDB reuses bonus/hit-points for healing amounts as well as max HP increases, e.g. the
    // Periapt of Health's "2d4 + 2". Dice mean healing, not max HP, and hp.bonuses.overall is a
    // deterministic formula field. Healing is handled by DDBItem's granted modifier damage parts.
    // A modifier with no value at all ("equal to your Warlock level" in the text only) yields an
    // empty formula that Foundry rejects, so it is left to the feature's enricher.
    const hpBonusModifiers = DDBModifiers.filterModifiersOld(this.grantedModifiers, "bonus", "hit-points")
      .filter((modifier) => !(modifier.dice ?? modifier.die));
    if (hpBonusModifiers.length > 0
      && (!this.ddbItem.definition || !("isConsumable" in this.ddbItem.definition) || !this.ddbItem.definition.isConsumable)
    ) {
      const hpBonus = hpBonusModifiers
        .map((modifier) => DDBModifiers.extractModifierValue(modifier))
        .filter((value) => value.trim() !== "")
        .join(" + ");
      if (hpBonus !== "") {
        this.effect.system.changes.push(ChangeHelper.unsignedAddChange(hpBonus, 14, "system.attributes.hp.bonuses.overall"));
      }
    }
  }

  _addSkillBonusEffect(modifiers: IDDBModifier[], skill: IDDBSkillsLookup) {
    const bonus = DDBModifiers.getValueFromModifiers(modifiers, this.document.name, skill.subType, "bonus");
    if (bonus) {
      logger.debug(`Generating ${skill.subType} skill bonus for ${this.document.name}`, bonus);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonus, 12, `system.skills.${skill.name}.roll.bonus`));
    }
  }

  _addSkillModeEffect(modifiers: IDDBModifier[], skill: IDDBSkillsLookup, mode = "advantage") {
    const allowedRestrictions = [
      "",
      null,
      "Sound Only",
      "Sight Only",
      "that rely on smell",
      "While the hood is up, checks made to Hide ",
    ];
    const advantage = DDBModifiers.filterModifiersOld(modifiers, mode, skill.subType, allowedRestrictions);
    if (advantage.length > 0) {
      logger.debug(`Generating ${skill.subType} skill ${mode} for ${this.document.name}`);
      const modifier = mode === "advantage" ? ChangeHelper.ADVANTAGE : ChangeHelper.DISADVANTAGE;
      this.effect.system.changes.push(ChangeHelper.skillRollModeChange(skill.name, modifier, 10));
      // handled by midi already
      // advantage/disadvantage on skill grants +/-5 passive bonus, https://www.dndbeyond.com/sources/phb/using-ability-scores#PassiveChecks
      // if (midiEffect === "advantage") {
      //   effects.push(generateAddChange(5, 5, `system.skills.${skill.name}.bonuses.passive`));
      // } else if (midiEffect === "disadvantage") {
      //   effects.push(generateAddChange(-5, 5, `system.skills.${skill.name}.bonuses.passive`));
      // }
    }
  }

  _addSkillPassiveBonusEffect(modifiers: IDDBModifier[], skill: IDDBSkillsLookup) {
    const bonus = DDBModifiers.getValueFromModifiers(modifiers, this.document.name, `passive-${skill.subType}`, "bonus");
    if (bonus) {
      logger.debug(`Generating ${skill.subType} skill bonus for ${this.document.name}`, bonus);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonus, 12, `system.skills.${skill.name}.bonuses.passive`));
    }
  }

  _addSkillBonuses() {
    DICTIONARY.actor.skills.forEach((skill) => {
      const newMods = this.grantedModifiers.filter((mod) => {
        if (mod.subType === `passive-${skill.subType}`) {
          const passiveMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "bonus", `passive-${skill.subType}`);
          const advantageMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "advantage", skill.subType);
          if (passiveMods.length > 0 && advantageMods.length > 0) return false;
          else return true;
        } else {
          return true;
        }
      });
      this._addSkillBonusEffect(newMods, skill);
      this._addSkillPassiveBonusEffect(newMods, skill);
      this._addSkillModeEffect(newMods, skill, "advantage");
      this._addSkillModeEffect(newMods, skill, "disadvantage");
    });
  }

  _addInitiativeBonuses() {
    const advantage = DDBModifiers.filterModifiersOld(this.grantedModifiers, "advantage", "initiative");
    if (advantage.length > 0) {
      logger.debug(`Generating Initiative advantage for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(1, 20, "flags.dnd5e.initiativeAdv"));
    }

    // alert feet gets special bonus
    if (this.document.name === "Alert") return;
    // an item's "while not incapacitated" (Scorpion Armor), "if the bearer isn't incapacitated"
    // (Shield of the Silver Dragon): the bonus is gated on the roller's status
    // the subject is the bearer, not an ally ("if an ally isn't incapacitated")
    const unlessIncapacitated = (mod: IModifiersMod) => this.type === "item"
      && (/\b(?:while|if|as long as)\s+(?:(?:you|the (?:bearer|wearer|wielder))\s+)?(?:(?:are|is)\s+)?(?:not|isn[’']t|aren[’']t)\s+incapacitated\b/i)
        .test(mod.restriction ?? "");
    const gated = this.grantedModifiers.filter(unlessIncapacitated);
    const ungated = this.grantedModifiers.filter((mod) => !unlessIncapacitated(mod));
    const bonus = DDBModifiers.getValueFromModifiers(ungated, "initiative", "initiative", "bonus");
    if (bonus) {
      logger.debug(`Generating Initiative bonus for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonus, 20, "system.attributes.init.roll.bonus"));
    }
    const gatedBonus = DDBModifiers.getValueFromModifiers(gated, "initiative", "initiative", "bonus");
    if (gatedBonus) {
      logger.debug(`Generating Initiative bonus while not Incapacitated for ${this.document.name}`);
      const change = ChangeHelper.unsignedAddChange(gatedBonus, 20, "system.attributes.init.roll.bonus");
      change.conditions = ChangeHelper.conditions(ChangeHelper.notStatusFilter("incapacitated"));
      this.effect.system.changes.push(change);
    }
  }

  /**
   * "Advantage on Constitution saving throws to maintain concentration" and its bonus cousins.
   * dnd5e rolls concentration through `attributes.concentration.roll`, so the mode and bonus land
   * there rather than on the ability save, which would also catch poison and petrification.
   */
  _addConcentrationChanges() {
    const key = "system.attributes.concentration.roll";
    for (const mode of ["advantage", "disadvantage"] as const) {
      const mods = this.concentrationModifiers.filter((mod) => mod.type === mode);
      if (mods.length === 0) continue;
      logger.debug(`Generating concentration ${mode} for ${this.document.name}`);
      const value = mode === "advantage" ? ChangeHelper.ADVANTAGE : ChangeHelper.DISADVANTAGE;
      this.effect.system.changes.push(ChangeHelper.concentrationRollModeChange(value, 20));
    }
    const bonus = this.concentrationModifiers
      .filter((mod) => mod.type === "bonus")
      .map((mod) => DDBModifiers.extractModifierValue(mod))
      .filter((value) => value !== "")
      .join(" + ");
    if (bonus) {
      logger.debug(`Generating concentration bonus for ${this.document.name}`, bonus);
      this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonus, 20, `${key}.bonus`));
    }
  }

  /**
   * Advantage or disadvantage on death saving throws (Durable, Tenacious, Deathwalker's Ward) as a
   * death roll mode change. Restricted modifiers ("while you have a soul trinket") name conditions
   * an effect cannot test, so they are left to enrichers.
   */
  _addDeathSaveModes() {
    for (const mode of ["advantage", "disadvantage"] as const) {
      const mods = DDBModifiers.filterModifiersOld(this.grantedModifiers, mode, "death-saving-throws");
      if (mods.length === 0) continue;
      logger.debug(`Generating death save ${mode} for ${this.document.name}`);
      this.effect.system.changes.push(mode === "advantage"
        ? ChangeHelper.advantageDeathSaveChange()
        : ChangeHelper.disadvantageDeathSaveChange());
    }
  }

  /**
   * Keys an enricher's own effect can take over from the generated effect. An enricher that builds
   * a named death save effect (Durable's Defy Death, Touch of Death's Pull of the Grave) from the
   * same DDB modifier would otherwise leave the sheet with two effects for one benefit.
   */
  static ENRICHER_REPLACEABLE_KEYS = ["system.attributes.death.roll.mode"];

  /** The replaceable keys the enricher's effect hints set, for the generator to leave out. */
  static enricherReplacedKeys(hints: IDDBEffectHint[] | null | undefined): string[] {
    const keys = new Set((hints ?? []).flatMap((hint) => (hint.changes ?? []).map((change) => change.key)));
    return EffectGenerator.ENRICHER_REPLACEABLE_KEYS.filter((key) => keys.has(key));
  }

  /**
   * Advantage or disadvantage on a class of attack roll (DDB subtypes such as `spell-attacks` or
   * `weapon-attacks`) as a dnd5e attack rule gated on the attack being rolled. An unrestricted
   * modifier gets the subtype's scope; a restricted one only lands when RestrictionRules can
   * express the restriction, otherwise it stays dropped like every other restricted modifier.
   */
  _addAttackRollModeRules() {
    const emitted = new Set<string>();
    for (const mode of ["advantage", "disadvantage"] as const) {
      for (const [subType, scope] of Object.entries(RestrictionRules.ATTACK_SUBTYPE_CONDITIONS)) {
        const mods = DDBModifiers.filterModifiersOld(this.grantedModifiers, mode, subType, null);
        for (const mod of mods) {
          let conditions = scope;
          if (mod.restriction && mod.restriction.trim() !== "") {
            const match = RestrictionRules.match(mod.restriction);
            if (!match?.conditions) {
              logger.debug(`Skipping restricted ${mode} ${subType} for ${this.document.name}: "${mod.restriction}"`);
              continue;
            }
            conditions = scope.concat(match.conditions);
          }
          const change = mode === "advantage"
            ? ChangeHelper.ruleAdvantageChange("attack", { conditions })
            : ChangeHelper.ruleDisadvantageChange("attack", { conditions });
          const signature = `${mode}:${change.conditions}`;
          if (emitted.has(signature)) continue;
          emitted.add(signature);
          logger.debug(`Generating ${mode} ${subType} attack rule for ${this.document.name}`);
          this.effect.system.changes.push(change);
        }
      }
    }
  }

  _addAttackRollDisadvantage() {
    if (!game.modules.get("midi-qol")?.active) return;
    const disadvantage = DDBModifiers.filterModifiersOld(this.grantedModifiers, "disadvantage", "attack-rolls-against-you");
    if (disadvantage.length > 0) {
      logger.debug(`Generating disadvantage for ${this.document.name}`);
      this.effect.system.changes.push(ChangeHelper.customChange(1, 5, "flags.midi-qol.grants.disadvantage.attack.all"));
    }
  }

  /**
   * Advantage on saves against spells (and magical effects). dnd5e cannot see what forced a save,
   * so this is midi's magic resistance or AC5e's `isSpell` (`isMagical` too when the restriction
   * names magical effects; AC5e on items only). The Holy Avenger's restriction is its aura, which its
   * enricher places, so it gets no AC5e twin.
   */
  _addMagicalAdvantage() {
    // the restrictions every document type has always matched, exactly
    const restrictions = [
      "against spells and magical effects",
      "Against Spells and Magical Effects",
      "Against Spells",
      "against spells",
      "Against spells",
      HOLY_AVENGER_SAVE_RESTRICTION,
    ];
    // items also match these spellings, without case and a closing full stop ("Against spells.");
    // features keep the exact list, as their enrichers were written against it
    const itemAliases = [
      "against spells and other magical effects",
      ITEM_SPELLS_ONLY_SAVE_RESTRICTION,
    ];
    const isItem = this.type === "item";
    const normalise = (value: string) => value.trim().replace(/\.$/, "").toLowerCase();
    const restriction = (mod: IModifiersMod) => (isItem ? normalise(mod.restriction ?? "") : mod.restriction ?? "");
    const wanted = isItem ? [...restrictions, ...itemAliases].map(normalise) : restrictions;
    const holyAvenger = isItem ? normalise(HOLY_AVENGER_SAVE_RESTRICTION) : HOLY_AVENGER_SAVE_RESTRICTION;
    const advantage = DDBModifiers.filterModifiersOld(this.grantedModifiers, "advantage", "saving-throws", null)
      .filter((mod) => wanted.includes(restriction(mod)));
    if (advantage.length === 0) return;
    logger.debug(`Generating magical advantage on saving throws for ${this.document.name}`);
    // midi's magic resistance also covers non-spell magical effects, too broad for a spells-only staff
    const midiAdvantage = advantage.filter((mod) => restriction(mod) !== normalise(ITEM_SPELLS_ONLY_SAVE_RESTRICTION));
    if (midiAdvantage.length > 0 && game.modules.get("midi-qol")?.active) {
      this.effect.system.changes.push(ChangeHelper.customChange("1", 5, "flags.midi-qol.magicResistance.all"));
    }
    const ownAdvantage = advantage.filter((mod) => restriction(mod) !== holyAvenger);
    // items only: the class and species features that need it carry their own (Sorcerous Shielding)
    if (this.type === "item" && ownAdvantage.length > 0 && AutoEffects.effectModules().ac5eInstalled) {
      const magical = ownAdvantage.some((mod) => (/magical effects/i).test(mod.restriction ?? ""));
      this.effect.system.changes.push(
        ChangeHelper.ac5eChange(magical ? "isSpell || isMagical" : "isSpell", 20, "flags.automated-conditions-5e.save.advantage"),
      );
    }
  }

  /**
   * The document's ruleset. Items and features stamp `system.source.rules` and the is2024 flag
   * before their effects are generated.
   */
  get #is2024(): boolean {
    const rules = foundry.utils.getProperty(this.document, "system.source.rules");
    if (rules === "2024") return true;
    if (rules === "2014") return false;
    return foundry.utils.getProperty(this.document, "flags.ddbimporter.is2024") === true;
  }

  /**
   * `speedType` "all" raises every speed through `movement.bonus`; DDB's generic "speed" modifier
   * asks for it on 2024 documents, where "Speed" means every speed, while in 2014 it is the
   * walking speed.
   */
  _addBonusSpeedChanges(subType: string, speedType: string | null = null) {
    const bonuses = this.grantedModifiers.filter((modifier) => modifier.type === "bonus" && modifier.subType === subType);
    // "Equal to Walking Speed"
    // max(10+(ceil(((@classes.monk.levels)-5)/4))*5,10)
    if (bonuses.length > 0) {
      logger.debug(`Generating ${subType} speed bonus for ${this.document.name}`);
      if (!speedType) {
        const innate = subType.split("-").slice(-1)[0];
        const speedEntry = DICTIONARY.actor.speeds.find((s) => s.innate === innate);
        if (!speedEntry) {
          logger.warn(`Unable to determine speed type for "${subType}", skipping speed bonus effect for ${this.document.name}`);
          return;
        }
        speedType = speedEntry.type;
      }
      const hasValue = (mod: IDDBModifier) => Number.isFinite(Number.parseInt(String(mod.value)));
      const valued = bonuses.filter(hasValue);
      if (valued.length > 0) {
        const bonusValue = valued.reduce((speed, mod) => speed + Number.parseInt(String(mod.value)), 0);
        if (speedType === "all") {
          this.effect.system.changes.push(ChangeHelper.movementBonusChange(bonusValue, 9));
        } else {
          this.effect.system.changes.push(ChangeHelper.unsignedAddChange(bonusValue, 9, `system.attributes.movement.speeds.${speedType}`));
        }
      }
      for (const bonus of bonuses.filter((mod) => !hasValue(mod))) {
        this._addUnvaluedSpeedBonus(bonus, speedType);
      }
    }
  }

  /**
   * DDB sends some speed bonuses with a null value and puts the speed in the restriction text
   * instead: "Equal to your walking speed", "30ft. swim speed", or "Speed Doubled" (Haste).
   * A modifier with a duration belongs to an activated property (Boots of Speed, Vanisher Hat),
   * so it is left to the item's enricher rather than becoming an always-on transfer effect.
   * Anything the text does not describe is skipped; parsing the null would emit NaN.
   */
  _addUnvaluedSpeedBonus(modifier: IDDBModifier, speedType: string) {
    if (modifier.duration) {
      logger.debug(`Skipping timed ${modifier.subType} speed bonus for ${this.document.name}`, { modifier });
      return;
    }
    const restriction = String(modifier.restriction ?? "");
    const multiplier = restriction.match(/speed (doubled|halved)/i);
    if (multiplier) {
      const key = "system.attributes.movement.multiplier";
      // DDB repeats the multiplier on every speed subType, but it applies to movement once
      if (this.effect.system.changes.some((change) => change.key === key)) return;
      const value = multiplier[1].toLowerCase() === "doubled" ? "2" : "0.5";
      this.effect.system.changes.push(ChangeHelper.movementMultiplierChange(value, 20));
      return;
    }
    if (speedType === "all") {
      logger.debug(`Skipping ${modifier.subType} speed bonus with no value for ${this.document.name}`, { modifier });
      return;
    }
    const key = `system.attributes.movement.speeds.${speedType}`;
    if ((/equal to your (walking )?speed/i).test(restriction)) {
      if (speedType === "walk") return;
      this.effect.system.changes.push(ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 5, key));
      return;
    }
    const distance = restriction.match(/(\d+)\s*(?:ft|feet|foot)\b/i);
    if (distance) {
      this.effect.system.changes.push(ChangeHelper.upgradeChange(Number.parseInt(distance[1]), 5, key));
      return;
    }
    logger.debug(`Skipping ${modifier.subType} speed bonus with no value for ${this.document.name}`, { modifier });
  }

  _addBonusSpeeds() {
    const speedBonuses = ["speed-walking", "speed-climbing", "speed-swimming", "speed-flying", "speed-burrowing"];
    speedBonuses.forEach((speed) => {
      this._addBonusSpeedChanges(speed);
    });

    this._addBonusSpeedChanges("unarmored-movement", "walk");
    this._addBonusSpeedChanges("speed", this.#is2024 ? "all" : "walk");
    // probably all, but doesn't handle cases of where no base speed set, so say fly gets set to 10.
  }

  _addWeaponAttackBonuses() {
    this._addAddBonusChanges(
      this.grantedModifiers,
      "melee-attacks",
      "system.rolls.attack.mwak.bonus",
    );
    this._addAddBonusChanges(
      this.grantedModifiers,
      "ranged-attacks",
      "system.rolls.attack.rwak.bonus",
    );
    this._addAddBonusChanges(
      this.grantedModifiers,
      "melee-weapon-attacks",
      "system.rolls.attack.mwak.bonus",
    );
    this._addAddBonusChanges(
      this.grantedModifiers,
      "ranged-weapon-attacks",
      "system.rolls.attack.rwak.bonus",
    );
    this._addAddBonusChanges(
      this.grantedModifiers,
      "weapon-attacks",
      "system.rolls.attack.mwak.bonus",
    );
    this._addAddBonusChanges(
      this.grantedModifiers,
      "weapon-attacks",
      "system.rolls.attack.rwak.bonus",
    );
    this._addUnarmedAttackBonus();
    this._addCantripDamageBonus();
  }

  /**
   * Generator types whose document is a character feature.
   */
  static FEATURE_TYPES: TEffectGeneratorType[] = ["feat", "feature"];

  /**
   * `bonus/unarmed-attacks` translates to `system.rolls.attack.<type>.bonus` and has a classification of the attack being
   * rolled (unarmed, plus "natural" for DDB natural weapons). Features only.
   * An item carrying the subtype is already handled by its own enricher.
   * Only unrestricted modifiers qualify: a restricted one needs its own reviewed
   * condition rather than a silently widened gate. See docs/effect-condition-candidates.md.
   */
  _addUnarmedAttackBonus() {
    if (!EffectGenerator.FEATURE_TYPES.includes(this.type)) return;
    // getValueFromModifiers disables restriction filtering, so the restriction gate is applied here
    const unrestricted = DDBModifiers.filterModifiersOld(this.grantedModifiers, "bonus", "unarmed-attacks");
    const bonus = DDBModifiers.getValueFromModifiers(unrestricted, this.document.name, "unarmed-attacks", "bonus");
    if (!bonus) return;
    logger.debug(`Generating unarmed attack bonus rule for ${this.document.name}`, bonus);
    this.effect.system.changes.push(ChangeHelper.ruleBonusChange("attack", bonus, {
      priority: 20,
      conditions: ChangeHelper.UNARMED_FILTER,
    }));
  }

  /**
   * `bonus/<class>-cantrip-damage` carrying a stat is Potent Spellcasting ("add your Wisdom modifier to
   * the damage you deal with any cleric cantrip"): a `damage:bonus` rule of that ability modifier, gated
   * on a cantrip granted by that class.
   *
   * The rules iterator applies a rule once per roll and every  cleric and druid cantrip is a single roll, so per roll is per cast.
   *
   * Features only, unrestricted modifiers only (the 2024 temp-HP rider is restricted and stays with its enricher)
   *
   * A feature whose rules text is not per-roll (artificer Fine Tuning: "one damage roll of the spell") opts out with
   * `clearAutoEffects` in an enricher and keeps its own automation.
   */
  _addCantripDamageBonus() {
    if (!EffectGenerator.FEATURE_TYPES.includes(this.type)) return;
    for (const modifier of this.grantedModifiers) {
      if (modifier.type !== "bonus") continue;
      const match = (/^([a-z-]+)-cantrip-damage$/).exec(modifier.subType ?? "");
      if (!match) continue;
      if (modifier.restriction && modifier.restriction !== "") continue;
      const ability = DICTIONARY.actor.abilities.find((a) => a.id === modifier.statId)?.value;
      if (!ability) continue;
      logger.debug(`Generating ${match[1]} cantrip damage rule for ${this.document.name}`, ability);
      this.effect.system.changes.push(ChangeHelper.ruleBonusChange("damage", `@abilities.${ability}.mod`, {
        priority: 20,
        conditions: [ChangeHelper.CANTRIP_FILTER, ChangeHelper.classSpellFilter(match[1])],
      }));
    }
  }

  _damageBonusFormula(modifiers: IModifiersMod[]): string | null {
    const bonus = modifiers
      .filter((mod) => mod.dice || mod.die || mod.value)
      .map((mod) => {
        const die = mod.dice ? mod.dice : mod.die ? mod.die : undefined;
        // parseDiceString joins mods with "", so undefined behaves identically to the previous null
        if (die) {
          return utils.parseDiceString(die.diceString, undefined, mod.subType ? `[${mod.subType}]` : undefined, undefined, true).diceString;
        } else {
          return utils.parseDiceString(String(mod.value), undefined, mod.subType ? `[${mod.subType}]` : undefined, undefined, true).diceString;
        }
      });
    return bonus.length > 0 ? bonus.join(" + ") : null;
  }

  _damageBonus(type: I5eAttackBonusTypes, modifiers: IModifiersMod[]) {
    const bonus = this._damageBonusFormula(modifiers);
    if (bonus) {
      logger.debug(`Generating ${type} damage for ${this.document.name}`);
      const change = ChangeHelper.unsignedAddChange(bonus, 22, `system.rolls.damage.${type}.bonus`);
      this.effect.system.changes.push(change);
    }
  }

  /**
   * A damage bonus that only applies to some attacks. `system.rolls.damage.<type>.bonus` cannot
   * express "in one hand", "unarmed" or "with a longbow", so these emit a rule change instead and
   * let the system test the filter against the attack actually being rolled.
   */
  _conditionedDamageBonus(modifiers: IModifiersMod[], conditions: IEffectChangeFilter | IEffectChangeFilter[], label: string) {
    const bonus = this._damageBonusFormula(modifiers);
    if (!bonus) return;
    logger.debug(`Generating ${label} damage for ${this.document.name}`);
    this.effect.system.changes.push(ChangeHelper.ruleBonusChange("damage", bonus, { priority: 22, conditions }));
  }

  /**
   * DDB carries these gates in the modifier subtype rather than in a restriction string, so the
   * restriction filtering keeps them; without a condition from this table they would apply to
   * every melee or every weapon damage roll.
   */
  static ATTACK_MODE_DAMAGE_SUBTYPES: Record<string, IEffectChangeFilter> = {
    "one-handed-melee-attacks": { k: "roll.attack.mode", v: "oneHanded" },
    // a weapon thrown as a ranged attack, from either hand (`thrown`, `thrown-offhand`)
    "thrown-weapon-attacks": { k: "roll.attack.mode", o: "startswith", v: "thrown" },
    "unarmed-attacks": ChangeHelper.UNARMED_FILTER,
  };

  /**
   * DDB names a weapon-specific damage bonus (Bracers of Archery: +2 with a longbow or shortbow)
   * by putting the weapon's slug in the modifier subtype. Resolve that slug to the dnd5e base item
   * id through the proficiency table so the rule can test `item.type.baseItem`; null for any
   * subtype that is not a weapon we know.
   */
  static OWN_WEAPON_ATTACK_SUBTYPES = ["melee-weapon-attacks", "ranged-weapon-attacks", "weapon-attacks"];

  /**
   * A weapon's own magic described as a weapon-attack modifier instead of `bonus / magic`: the 2024
   * records give "+2 to attack and damage rolls" as `bonus / melee-weapon-attacks`, and an extra
   * die on a hit ("Extra 2d8 Necrotic Damage if hit with weapon") the same way. On the weapon
   * itself they are its magical bonus and extra damage, never a bonus to every attack the actor
   * makes. The flat bonus comes from the value or, when DDB leaves it empty, the restriction's "+N".
   */
  static ownWeaponAttackModifiers(modifiers: IDDBModifier[]): {
    bonus: number;
    extraDamage: { diceString: string; type: string }[];
    modifiers: IDDBModifier[];
  } {
    const result = { bonus: 0, extraDamage: [] as { diceString: string; type: string }[], modifiers: [] as IDDBModifier[] };
    for (const modifier of modifiers) {
      if (modifier.type !== "bonus" || !EffectGenerator.OWN_WEAPON_ATTACK_SUBTYPES.includes(modifier.subType ?? "")) continue;
      const restriction = modifier.restriction ?? "";
      const diceString = modifier.dice?.diceString;
      if (diceString) {
        const type = (/\b(\w+) damage\b/i).exec(restriction)?.[1]?.toLowerCase();
        if (!type || !DICTIONARY.actions.damageType.some((damage) => damage.name === type)) continue;
        result.extraDamage.push({ diceString, type });
        result.modifiers.push(modifier);
        continue;
      }
      if (restriction !== "" && !(/\battack (?:rolls )?and damage rolls\b/i).test(restriction)) continue;
      const value = Number.isInteger(modifier.value) && Number(modifier.value) !== 0
        ? Number(modifier.value)
        : Number((/\+(\d+)/).exec(restriction)?.[1] ?? 0);
      if (value === 0) continue;
      result.bonus += value;
      result.modifiers.push(modifier);
    }
    return result;
  }

  static weaponBaseItemForSubType(subType: string | null | undefined): string | null {
    if (!subType) return null;
    const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const weapon = DICTIONARY.actor.proficiencies.find((p) =>
      p.type === "Weapon" && Boolean(p.foundryValue) && slug(p.name) === subType);
    return weapon?.foundryValue || null;
  }

  _addGlobalDamageBonus() {
    // melee restricted attacks
    const meleeRestrictions = ["Melee Weapon Attacks"];
    const meleeRestrictedMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "damage", null, meleeRestrictions);
    this._damageBonus("mwak", meleeRestrictedMods);

    const rangedRestrictions = ["Ranged Weapon Attacks"];
    const rangedRestrictionMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "damage", null, rangedRestrictions);
    this._damageBonus("rwak", rangedRestrictionMods);

    const modeSubTypes = EffectGenerator.ATTACK_MODE_DAMAGE_SUBTYPES;
    for (const [subType, conditions] of Object.entries(modeSubTypes)) {
      const subTypeMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "damage", subType);
      this._conditionedDamageBonus(subTypeMods, conditions, subType);
    }

    // a bonus for one weapon type is conditioned on that base item; it is not a melee or ranged bonus
    const weaponSubTypes = new Set<string>();
    for (const mod of DDBModifiers.filterModifiersOld(this.grantedModifiers, "damage", null)) {
      if (mod.subType && EffectGenerator.weaponBaseItemForSubType(mod.subType)) weaponSubTypes.add(mod.subType);
    }
    for (const subType of weaponSubTypes) {
      const baseItem = EffectGenerator.weaponBaseItemForSubType(subType) as string;
      const subTypeMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "damage", subType);
      this._conditionedDamageBonus(subTypeMods, { k: "item.type.baseItem", o: "exact", v: baseItem }, subType);
    }

    const allBonusMods = DDBModifiers.filterModifiersOld(this.grantedModifiers, "damage", null)
      .filter((mod) => !Object.keys(modeSubTypes).includes(mod.subType))
      .filter((mod) => !weaponSubTypes.has(mod.subType))
      .filter((mod) => mod.dice || mod.die || mod.value);
    if (allBonusMods.length > 0) {
      logger.debug(`Generating all damage for ${this.document.name}`);
      this._damageBonus("mwak", allBonusMods);
      this._damageBonus("rwak", allBonusMods);
    }
  }

  _addAttunementSlots() {
    const bonus = DDBModifiers.getValueFromModifiers(this.grantedModifiers, this.document.name, "attunement-slots", "set");
    if (bonus) {
      logger.debug(`Generating Attunement bonus for ${this.document.name}`, bonus);
      this.effect.system.changes.push(ChangeHelper.upgradeChange(bonus, 11, "system.attributes.attunement.max"));
    }
  }

  _processConsumableEffect() {
    const label = `${this.document.name} - Consumable Effects`;
    this.effect.name = label;
    this.effect.disabled = false;
    this.effect.transfer = false;
    foundry.utils.setProperty(this.effect, "flags.ddbimporter.disabled", false);
    foundry.utils.setProperty(this.effect, "flags.dae.transfer", false);
    // The changes read the drinker's data (walking speed, Dexterity). DAE's legacy application mode fills @
    // from the user when the effect is applied; its dnd5e mode keeps @ for the drinker, as dnd5e does
    // without DAE. Set per effect, so it holds whatever the world's mode or whether DAE was active here.
    foundry.utils.setProperty(this.effect, "flags.dae.applicationMode", "dnd5e");
    // DAE before 14.6 has no application modes and always fills @ from the user, but restores ## on the
    // target, so the walking speed is deferred there (which only works while that DAE is active)
    const dae = game.modules.get("dae");
    if (dae?.active && dae.version && foundry.utils.isNewerVersion("14.6.0", dae.version)) {
      for (const change of this.effect.system.changes) {
        if (typeof change.value === "string") {
          change.value = change.value.replaceAll("@attributes.movement.speeds.walk", "##attributes.movement.speeds.walk");
        }
      }
    }
    if (foundry.utils.hasProperty(this.document.system, "uses")) {
      foundry.utils.setProperty(this.document, "system.uses.autoDestroy", true);
    }
  }

  _addEffectFlags(effect: I5eEffectData) {
    // check attunement status etc
    const definition = this.ddbItem.definition;
    const canEquip = (definition && "canEquip" in definition && definition.canEquip) ?? false;
    const canAttune = (definition && "canAttune" in definition && definition.canAttune) ?? false;
    const isConsumable = (definition && "isConsumable" in definition && definition.isConsumable) ?? false;
    const isEquipped = ("equipped" in this.ddbItem && this.ddbItem.equipped) ?? false;
    const isAttuned = ("isAttuned" in this.ddbItem && this.ddbItem.isAttuned) ?? false;
    const filterType = (definition && "filterType" in definition && definition.filterType) ?? null;

    if (
      !canEquip && !canAttune && !isConsumable
      && DICTIONARY.types.inventory.includes(this.document.type)
    ) {
      // if item just gives a thing and not potion/scroll
      effect.disabled = false;
      foundry.utils.setProperty(effect, "flags.ddbimporter.disabled", false);
      foundry.utils.setProperty(this.document, "flags.dae.alwaysActive", true);
    } else if (
      this.isCompendiumItem
      || this.document.type === "feat"
      || (isAttuned && isEquipped) // if it is attuned and equipped
      || (isAttuned && !canEquip) // if it is attuned but can't equip
      || (!canAttune && isEquipped) // can't attune but is equipped
    ) {
      foundry.utils.setProperty(this.document, "flags.dae.alwaysActive", false);
      foundry.utils.setProperty(effect, "flags.ddbimporter.disabled", false);
      effect.disabled = false;
    } else {
      effect.disabled = true;
      foundry.utils.setProperty(effect, "flags.ddbimporter.disabled", true);
      foundry.utils.setProperty(this.document, "flags.dae.alwaysActive", false);
    }

    if ("id" in this.ddbItem) {
      foundry.utils.setProperty(effect, "flags.ddbimporter.itemId", this.ddbItem.id);
    }
    if ("entityTypeId" in this.ddbItem) {
      foundry.utils.setProperty(effect, "flags.ddbimporter.itemEntityTypeId", this.ddbItem.entityTypeId);
    }
    // set dae flag for active equipped
    if (canEquip || canAttune) {
      foundry.utils.setProperty(this.document, "flags.dae.activeEquipped", true);
    } else {
      foundry.utils.setProperty(this.document, "flags.dae.activeEquipped", false);
    }

    // anything the item parser makes a potion consumable (potion-tagged wondrous items, vial and flask gear)
    const isPotion = filterType === "Potion"
      || (this.document.type === "consumable" && foundry.utils.getProperty(this.document, "system.type.value") === "potion");
    if (isPotion) {
      this._processConsumableEffect();
    }

    return effect;
  }


  generateGenericEffects() {
    this._addGlobalSavingBonusEffect();
    this._addAddBonusChanges(
      this.grantedModifiers,
      "ability-checks",
      "system.rolls.ability.check.bonus",
    );
    this._addAddBonusChanges(
      this.grantedModifiers,
      "skill-checks",
      "system.rolls.ability.skill.bonus",
    );
    this._addLanguages();
    this._addDamageConditions();
    this._addCriticalHitImmunities();
    this._addStatChanges();
    this._addStatBonuses();
    this._addSenseBonus();
    this._addProficiencyBonus();
    this._addSetSpeeds();
    this._addSpellAttackBonuses();
    this._addProficiencies();
    this._addHPEffect();
    this._addSkillBonuses();
    this._addInitiativeBonuses();
    this._addConcentrationChanges();
    this._addDeathSaveModes();
    this._addAttackRollModeRules();
    this._addAttackRollDisadvantage();
    this._addMagicalAdvantage();
    this._addBonusSpeeds();
    this._addWeaponAttackBonuses();
    this._addGlobalDamageBonus();
    this._addAttunementSlots();

    const hasInitiative = this.effect.system.changes.find((c) => c.key === "system.attributes.init.roll.bonus"
      && c.type === "add");
    const hasCheck = this.effect.system.changes.find((c) => c.key === "system.rolls.ability.check.bonus"
      && c.type === "add");

    if (hasInitiative && hasCheck) {
      this.effect.system.changes = this.effect.system.changes.filter((c) => !(c.key === "system.attributes.init.roll.bonus"
        && c.type === "add"
        && c.value === hasCheck.value));
    }

    if (this.replacedChangeKeys.length > 0) {
      this.effect.system.changes = this.effect.system.changes.filter((c) => !this.replacedChangeKeys.includes(c.key));
    }

    // if we don't have effects, lets return the item
    if (this.effect.system.changes.length === 0) return;

    this._addEffectFlags(this.effect);
    (this.document.effects ??= []).push(this.effect);

  }

  // AC GENERATION


  _addACSetChange(subType: string) {
    let bonuses: string | number = 0;

    const setMods = this.grantedModifiers.filter((mod) => mod.type === "set" && mod.subType === subType);
    const grantedStatMods = setMods.filter((mod) => mod.statId !== null);

    let acBase = 10;
    const bonusStats: string[] = [];
    const bonusValues: number[] = [];
    if (grantedStatMods.length > 0) {
      grantedStatMods.forEach((mod) => {
        const ability = DICTIONARY.actor.abilities.find((ability) => ability.id === mod.statId);
        if (!ability) {
          logger.warn(`Unable to determine ability for stat id "${mod.statId}", skipping AC set stat for ${this.document.name}`);
          return;
        }
        bonusStats.push(`@abilities.${ability.value}.mod`);
        if (mod.value && Number.isInteger(mod.value)) {
          bonusValues.push(parseInt(String(mod.value)));
        }
      });
      acBase += bonusValues.reduce((a, b) => a + b, 0);
      bonuses = bonusStats.join(" + ");
    } else if (setMods.length > 0) {
      // others are picked up here e.g. Draconic Resilience
      const fixedValues = setMods
        .filter((mod) => Number.isInteger(mod.value))
        .map((mod) => parseInt(String(mod.value)));
      if (fixedValues.length > 0) bonuses = Math.max(...fixedValues);
    }

    const maxDexTypes = ["ac-max-dex-unarmored-modifier", "ac-max-dex-modifier"];

    if (bonuses && bonuses !== 0) {
      const bonusSum = Number.isInteger(bonuses) ? 10 + parseInt(String(bonuses)) : `${acBase} + ${bonuses}`;
      // eslint-disable-next-line no-useless-assignment
      let formula = "";
      switch (subType) {
        case "unarmored-armor-class": {
          let maxDexMod = 99;
          const ignoreDexMod = this.grantedModifiers.some((mod) => mod.type === "ignore" && mod.subType === "unarmored-dex-ac-bonus");
          const maxDexArray = this.grantedModifiers
            .filter((mod) => mod.type === "set" && maxDexTypes.includes(mod.subType))
            .map((mod) => parseInt(String(mod.value)));
          if (maxDexArray.length > 0) maxDexMod = Math.min(...maxDexArray);
          if (ignoreDexMod) {
            formula = `${bonusSum}`;
          } else if (maxDexMod === 99) {
            formula = `${bonusSum} + @abilities.dex.mod`;
          } else {
            // formula = `@abilities.dex.mod > ${maxDexMod} ? ${bonusSum} + ${maxDexMod} : ${bonusSum} + @abilities.dex.mod`;
            formula = `min(${bonusSum} + ${maxDexMod}, ${bonusSum} + @abilities.dex.mod)`;
          }
          break;
        }
        default: {
          formula = `${bonusSum} + @abilities.dex.mod`;
        }
      }

      logger.debug(`Generating ${subType} AC set for ${this.document.name}: ${formula}`);

      this.effect.system.changes.push(
        ChangeHelper.acFormulaAddChange(formula, 15),
      );
    }
  }

  _addACSetChanges() {
    const stats = ["unarmored-armor-class"];
    stats.forEach((set) => {
      this._addACSetChange(set);
    });
  }


  /**
   * The armor an "armored" AC bonus (the Defense fighting style) needs. dnd5e 6.1.0 gathers the
   * equipped armor before effects apply; earlier releases gather it afterwards (#7705), so there the
   * condition would never match and the bonus stays ungated.
   */
  static get ARMORED_AC_CONDITION(): IEffectChangeFilter | null {
    if (!SystemHelpers.dnd5eAtLeast("6.1.0")) return null;
    return { k: "attributes.ac.equippedArmor.system.type.value", o: "in", v: ["light", "medium", "heavy"] };
  }

  /** The no-armor gate of an "unarmored" AC bonus ("while you are wearing no armor"), on 6.1.0+. */
  static get UNARMORED_AC_CONDITION(): IEffectChangeFilter | null {
    const armored = EffectGenerator.ARMORED_AC_CONDITION;
    return armored ? { o: "NOT", v: armored } : null;
  }

  _addACBonusChanges(subType: string, restrictions: (string | null)[] = AC_RESTRICTIONS) {
    const bonusModifiers = DDBModifiers.filterModifiersOld(this.grantedModifiers, "bonus", subType, restrictions);
    // I added subtype here, but this might need to be null
    const bonus = DDBModifiers.getValueFromModifiers(bonusModifiers, "bonus", subType);
    if (bonus) {
      logger.debug(`Generating ${subType} bonus for ${this.document.name}: ${bonus}`);
      const change = ChangeHelper.unsignedAddChange(`+ ${bonus}`, 18, "system.attributes.ac.bonus");
      const armorGate = subType === "armored-armor-class"
        ? EffectGenerator.ARMORED_AC_CONDITION
        : subType === "unarmored-armor-class" ? EffectGenerator.UNARMORED_AC_CONDITION : null;
      if (armorGate) change.conditions = ChangeHelper.conditions(armorGate);
      this.effect.system.changes.push(change);
    }
  }

  _generateBaseACEffectChanges() {
    if (this.noGenerate) return;
    logger.debug(`Generating supported AC changes for ${this.document.name} for effect ${this.effect.name}`);

    // base ac from modifiers
    this._addACSetChanges();

    // ac bonus effects
    this._addACBonusChanges("armor-class");
    this._addACBonusChanges("unarmored-armor-class");
    this._addACBonusChanges("armored-armor-class");
    this._addACBonusChanges("dual-wield-armor-class");
  }

  _generateBaseACItemEffect() {
    const noACValue = !("armor" in this.document.system) || !this.document.system?.armor?.value;

    if (this.noGenerate && noACValue) return;
    logger.debug(`Generating supported AC effects for ${this.document.name}`);

    // generate flags for effect (e.g. checking attunement and equipped status)
    this._generateBaseACEffectChanges();
  }


  generateACEffects() {
    switch (this.type) {
      case "infusion":
      case "equipment":
      case "item":
      case "feature":
      case "feat": {
        if (this.document.type === "equipment") {
          if (this.type === "infusion"
            || (this.document.system.type?.value
              && ["trinket", "clothing", "ring"].includes(this.document.system.type.value))
          ) {
            this._generateBaseACItemEffect();
          }
        } else if (this.effect.transfer || this.type === "infusion") {
          this._generateBaseACEffectChanges();
        } else {
          this._generateBaseACItemEffect();
        }
        break;
      }
      // no default
    }

    if (this.effect.system.changes.length === 0) return;
    // generate flags for effect (e.g. checking attunement and equipped status)
    this._addEffectFlags(this.effect);
    (this.document.effects ??= []).push(this.effect);
  }

  generate() {
    if (this.noGenerate) return;
    logger.debug(`Auto Generating Effects for ${this.document.name}`, { ddbItem: this.ddbItem });

    this.generateGenericEffects();
    this.document = MidiEffects.applyDefaultMidiFlags(this.document);

    // the AC changes start on a fresh effect, so the generic one is never pushed twice; it shares the
    // generic effect's name, and the merge below folds the two back together when they match
    this._generateDataStub();
    this.generateACEffects();

    const effects = this.document.effects ?? [];
    if (effects.length > 0
      || foundry.utils.hasProperty(this.document, "flags.dae")
      || foundry.utils.hasProperty(this.document, "flags.midi-qol.onUseMacroName")
    ) {
      logger.debug(`${this.type} effect ${this.document.name}:`, {
        document: foundry.utils.duplicate(this.document),
      });
      foundry.utils.setProperty(this.document, "flags.ddbimporter.effectsApplied", true);

      const firstEffect = effects[0];
      if (firstEffect && effects.every((e) =>
        e.name === firstEffect.name
        && e.disabled === firstEffect.disabled
        && e.transfer === firstEffect.transfer
        && isEqual(e.duration, firstEffect.duration))
      ) {
        const baseEffect = firstEffect;
        (baseEffect.system ??= {}).changes = effects.flatMap((e) => e.system?.changes ?? []);
        baseEffect.statuses = Array.from(new Set(effects.flatMap((e) => e.statuses ?? [])));
        const flags = {};
        effects.forEach((e) => {
          foundry.utils.mergeObject(flags, e.flags, {
            inplace: true,
            insertValues: true,
            insertKeys: true,
            recursive: true,
          });
        });
        baseEffect.flags = flags;
        this.document.effects = [baseEffect];
      }
    }
  }

  static generateEffects({ ddb, character, ddbItem, document, isCompendiumItem, type, description = "", replacedChangeKeys = [] }: {
    ddb: IDDBData;
    character: I5eActorData;
    ddbItem: IDDBInventoryItem | IDDBClassFeature | IDDBBackground | IDDBRacialTrait | IDDBFeat;
    document: I5eFeatureItem | I5eInventoryItem | I5eBackgroundItem | I5eRaceItem;
    isCompendiumItem: boolean;
    type: TEffectGeneratorType;
    description: string;
    replacedChangeKeys?: string[];
  }) {
    const generator = new EffectGenerator({
      ddb,
      character,
      ddbItem,
      document,
      isCompendiumItem,
      type,
      description,
      replacedChangeKeys,
    });

    generator.generate();

    logger.debug(`Adding effects to ${foundry.utils.getProperty(ddbItem, "name") ?? ddbItem.definition?.name}`, {
      generator,
      ddbItem,
    });
    return generator.document;

  }

  // expiry translation lives in the EffectExpiryHelpers leaf so AutoEffects can
  // use it without importing EffectGenerator (which imports AutoEffects); these
  // statics stay as the established call surface
  static applyNativeExpiry = applyNativeExpiry;

  static applyDaeSpecialDurations = applyDaeSpecialDurations;

}
