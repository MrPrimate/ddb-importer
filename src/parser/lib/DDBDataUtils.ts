import logger from "../../lib/Logger";
import utils from "../../lib/Utils";
import { DICTIONARY } from "../../config/_module";
import SystemHelpers from "../../lib/SystemHelpers";
import DDBSources from "../../lib/DDBSources";
import { findSpecialAdvancement } from "./SpecialAdvancements";
import { IResetType } from "../../config/dictionary/actor/resets";

interface IDDBDataUtilsLimitedUses {
  data: TDDBLimitedUses;
  description?: string;
  scaleValue?: string | null;
}

type TNameTypes = TDDBActionTypes | TDDBFeatureMixinDefinitions | IDDBInventoryItem;

export default class DDBDataUtils {

  static getName(ddb: IDDBData, item: TNameTypes, character: I5ePCData | null = null, allowCustom = true): string {
    // spell name
    const customName = character && allowCustom
      ? DDBDataUtils.getCustomValueFromCharacter(item, character, 8)
      ?? DDBDataUtils.getLinkedActionCustomValue(ddb, item, character, 8)
      : null;
      // : DDBDataUtils.getCustomValue(item, ddb, 8);
    if (customName) {
      return utils.nameString(String(customName));
    } else if ("definition" in item && item.definition?.name) {
      return utils.nameString(item.definition.name);
    } else if ("name" in item && item.name) {
      return utils.nameString(item.name);
    } else {
      logger.error("Unable to determine name for:", item);
      return "Unknown thing.";
    }
  }

  static isComponentIdInClassFeatures(ddb: IDDBData, componentId: number, classId: number): boolean {
    return ddb.character.classes
      .filter((klass) => classId === klass.definition?.id || classId === klass.subclassDefinition?.id)
      .some((klass) =>
        klass.classFeatures.some((feat) => feat.definition.id == componentId),
      );
  }

  static getClassFeatureIds(ddb: IDDBData, { classId = null, requiredLevel = null, exactLevel = null }: { classId?: number | null; requiredLevel?: number | null; exactLevel?: number | null } = {}): number[] {
    return ddb.character.classes
      .filter((klass) =>
        (classId === null
          ? true
          : (classId === klass.definition?.id || classId === klass.subclassDefinition?.id)),
      ).map((klass) => klass.classFeatures)
      .flat()
      .filter((feat) =>
        (requiredLevel === null || feat.definition.requiredLevel >= requiredLevel)
        && (exactLevel === null || feat.definition.requiredLevel == exactLevel),
      ).map((feat) => feat.definition.id);
  }

  static getCustomValueFromCharacter(ddbItem: TNameTypes, character: I5ePCData, type: number) {
    if (!character) return null;
    const characterValues = character.flags?.ddbimporter?.dndbeyond?.characterValues;
    if (!characterValues) return null;
    const customValue = characterValues.filter((value) =>
      value.valueId == ddbItem.id
      && value.valueTypeId == ddbItem.entityTypeId,
    );

    if (customValue) {
      const value = customValue.find((value) => value.typeId == type);
      if (value) return value.value;
    }
    return null;
  }

  /**
   * DDB attaches custom values (e.g. a renamed action) to the action entity, but most
   * documents are built from the parent feature/trait definition, which has a different
   * id and entityTypeId. Actions point back at their parent via componentId/componentTypeId,
   * so use that link to find a custom value set on the feature's action.
   */
  static getLinkedActionCustomValue(ddb: IDDBData, item: TNameTypes, character: I5ePCData, type: number) {
    const actions = ddb?.character?.actions;
    // null ids would loosely match null componentIds, so only look up real ids
    if (!actions || item.id == null || item.entityTypeId == null) return null;
    const linkedActions = Object.values(actions)
      .flat()
      .filter((action) =>
        action
        && action.componentId == item.id
        && action.componentTypeId == item.entityTypeId,
      );
    // ambiguous when a feature spawns more than one action (e.g. Breath Weapon), so skip
    if (linkedActions.length !== 1) return null;
    return DDBDataUtils.getCustomValueFromCharacter(linkedActions[0], character, type);
  }

  static getCustomValue(foundryItem: I5ePCItem, ddb: IDDBData, type: number) {
    const characterValues = ddb.character?.characterValues;
    if (!characterValues) return null;
    const ddbImporterFlags = foundryItem.flags.ddbimporter;
    if (!ddbImporterFlags) return null;
    const customValue = characterValues.filter(
      (value) =>
        (value.valueId == ddbImporterFlags.dndbeyond?.id
          && value.valueTypeId == ddbImporterFlags.dndbeyond?.entityTypeId)
        || (value.valueId == ddbImporterFlags.id
          && value.valueTypeId == ddbImporterFlags.entityTypeId),
    );

    if (customValue) {
      const customName = customValue.find((value) => value.typeId == type);
      if (customName) return customName.value;
    }
    return null;
  }

  static addCustomValues<T extends I5ePCConsumptionItems>(ddb: IDDBData, foundryItem: T): T {
    // to hit override requires a lot of crunching
    // const toHitOverride = DDBDataUtils.getCustomValue(item, character, 13);
    const toHitBonus = DDBDataUtils.getCustomValue(foundryItem, ddb, 12);
    const damageBonus = DDBDataUtils.getCustomValue(foundryItem, ddb, 10);
    // const displayAsAttack = DDBDataUtils.getCustomValue(item, character, 16);
    const costOverride = DDBDataUtils.getCustomValue(foundryItem, ddb, 19);
    const weightOverride = DDBDataUtils.getCustomValue(foundryItem, ddb, 22);
    // dual wield 18
    // silvered
    const silvered = DDBDataUtils.getCustomValue(foundryItem, ddb, 20);
    // adamantine
    const adamantine = DDBDataUtils.getCustomValue(foundryItem, ddb, 21);
    // off-hand
    // const offHand = DDBDataUtils.getCustomValue(ddbItem, character, 18);
    const dcOverride = DDBDataUtils.getCustomValue(foundryItem, ddb, 15);
    const dcBonus = DDBDataUtils.getCustomValue(foundryItem, ddb, 14);

    if ("activities" in foundryItem.system) {
      const { activities } = foundryItem.system;
      Object.keys(activities).forEach((id) => {
        const activity = activities[id];

        if (activity.type === "attack") {
          if (toHitBonus) {
            const attack = activity.attack;
            const existingBonus = attack?.bonus;
            if (attack && existingBonus
              && (parseInt(existingBonus) === 0
              || existingBonus === "")
            ) {
              attack.bonus = String(toHitBonus);
            } else if (attack && existingBonus) {
              attack.bonus += ` + ${toHitBonus}`;
            } else {
              foundry.utils.setProperty(activity, "attack.bonus", toHitBonus);
            }
          }
        }
        if ("damage" in activity && damageBonus && activity.damage?.parts) {
          const part = SystemHelpers.buildDamagePart({ damageString: String(damageBonus) });
          activity.damage.parts.push(part);
        }
        if (activity.type === "save") {
          const saveDc = activity.save.dc;
          if (dcBonus && saveDc) {
            const dc = foundry.utils.getProperty(foundryItem, "flags.ddbimporter.dndbeyond.dc") as string | undefined;
            if (dc) {
              saveDc.formula = `${dc + dcBonus}`;
              saveDc.calculation = "";
            }
          }
          if (dcOverride && saveDc) {
            saveDc.formula = String(dcOverride);
            saveDc.calculation = "";
          }
        }

        activities[id] = activity;
      });
    }

    if ("cost" in foundryItem.system && costOverride) {
      foundryItem.system.cost = costOverride;
    }
    if ("weight" in foundryItem.system && weightOverride) {
      foundryItem.system.weight.value = parseInt(String(weightOverride));
    }
    if (silvered) {
      foundryItem.system.properties = utils.addToProperties(foundryItem.system.properties, "sil");
    }
    if (adamantine) {
      foundryItem.system.properties = utils.addToProperties(foundryItem.system.properties, "ada");
    }
    return foundryItem;
  }

  static displayAsAttack(_ddb: IDDBData, item: TDDBActionTypes, character: I5ePCData | null = null) {
    const customDisplay = character
      ? DDBDataUtils.getCustomValueFromCharacter(item, character, 16)
      : null; // DDBDataUtils.getCustomValue(item, ddb, 16);
    if (typeof customDisplay == "boolean") {
      return customDisplay;
    } else if (foundry.utils.hasProperty(item, "displayAsAttack")) {
      return item.displayAsAttack;
    } else {
      return false;
    }
  }

  static hasChosenCharacterOption(ddb: IDDBData, optionName: string): boolean {
    const hasClassOptions = [
      ...(ddb.character.options.race ?? []),
      ...(ddb.character.options.class ?? []),
      ...(ddb.character.options.feat ?? []),
    ].some((option) => option.definition.name === optionName);
    return hasClassOptions;
  }

  /**
   * Whether the character has taken a feat by name. 2024 Fighting Style choices land here as feats,
   * not in `character.options`, so `hasChosenCharacterOption` does not see them.
   * @param {IDDBData} ddb the DDB character data
   * @param {string} featName the feat definition name
   * @returns {boolean} true if a feat with that name is present
   */
  static hasCharacterFeat(ddb: IDDBData, featName: string): boolean {
    return (ddb.character.feats ?? []).some((feat) => feat.definition?.name === featName);
  }

  static ELEMENTAL_ADEPT_TYPES = ["acid", "cold", "fire", "lightning", "thunder"];

  /**
   * The damage types the character has taken Elemental Adept for. The feat is repeatable, and DDB
   * records each pick as a feat option named for the damage type ("Fire"). Some feat definitions
   * carry the type in the name instead ("Elemental Adept (Fire)"), so both are read.
   * @param {IDDBData} ddb the DDB character data
   * @returns {string[]} lowercase dnd5e damage types, empty without the feat
   */
  static getElementalAdeptTypes(ddb: IDDBData): string[] {
    const types = new Set<string>();
    const featIds = new Set<number>();
    for (const feat of ddb.character.feats ?? []) {
      const name = feat.definition?.name ?? "";
      if (!name.startsWith("Elemental Adept")) continue;
      featIds.add(feat.definition.id);
      const named = name.match(/\((\w+)\)/)?.[1]?.toLowerCase();
      if (named && DDBDataUtils.ELEMENTAL_ADEPT_TYPES.includes(named)) types.add(named);
    }
    if (featIds.size === 0) return [];
    for (const option of ddb.character.options?.feat ?? []) {
      if (!featIds.has(option.componentId)) continue;
      const chosen = (option.definition?.name ?? "").toLowerCase();
      if (DDBDataUtils.ELEMENTAL_ADEPT_TYPES.includes(chosen)) types.add(chosen);
    }
    return [...types];
  }

  static getClassFromOptionID(ddb: IDDBData, optionId: number): IDDBClass | undefined {
    // Use case class spell - which class?
    // componentId on spells.class[0].componentId = options.class[0].definition.id
    // options.class[0].definition.componentId = classes[0].classFeatures[0].definition.id
    const option = ddb.character.options.class?.find((option) => option.definition.id === optionId);

    if (option) {
      const klass = ddb.character.classes.find((klass) =>
        klass.classFeatures.some((feature) => feature.definition.id === option.componentId),
      );
      return klass;
    }

    if (ddb.classOptions) {
      const option = ddb.classOptions.find((option) => option.id === optionId);
      if (option) {
        const klass = ddb.character.classes.find((cls) => cls.definition.id === option.classId)
          ?? ddb.character.classes.find((cls) => cls.subclassDefinition?.id === option.classId);
        return klass;
      }
    }

    return undefined;
  }

  static getFeatureFromOptionId(ddb: IDDBData, optionId: number, type: "race" | "class" | "feat"): IDDBRacialTrait | undefined {
    const option = ddb.character.options[type]?.find((option) => option.definition.id === optionId);

    if (!option) return undefined;

    if (type === "race") {
      const trait = ddb.character.race.racialTraits.find((component) => component.definition.id === option.componentId);
      if (trait) return trait;
    }

    return undefined;
  }

  /**
   * Look up a component by id
   * For now we assume that most features we are going to want to get a scaling value
   * from are character options
   * @param {*} ddb
   * @param {*} featureId
   */

  /**
   * The optional class features (DDB classOptions) the character has, by default only those its class
   * or subclass level has reached.
   */
  static validOptionalClassFeatures(ddb: IDDBData, { requireLevel = true } = {}): IDDBClassFeatureDefinition[] {
    return (ddb.classOptions ?? [])
      .filter((feat) => {
        if (!requireLevel || !foundry.utils.hasProperty(feat, "requiredLevel")) return true;
        const requiredLevel = foundry.utils.getProperty(feat, "requiredLevel") as number;
        const featClassId = foundry.utils.getProperty(feat, "classId") as number;
        const klass = ddb.character.classes.find((cls) => cls.definition.id === featClassId
          || cls.subclassDefinition?.id === featClassId);
        if (!klass) {
          logger.info(`Unable to determine class for optional feature ${foundry.utils.getProperty(feat, "name")}, you might not have a suitable subclass`, { feat, requiredLevel });
          return false;
        }
        return klass.level >= requiredLevel;
      });
  }

  /**
   * Whether a feat in DDB's character.feats is active on the character: granted by a component it has,
   * its background, or one of its choices. A feat DDB disguises (__DISGUISE_FEAT,
   * __DISPLAY_WITH_DATA_ORIGIN) that nothing it has grants is hidden on DDB, so it is inactive and
   * neither it nor the spells it grants import (an unpicked Dark Bargain still lists its Polymorph).
   */
  static isFeatActive(ddb: IDDBData, feat: IDDBFeat): boolean {
    if (feat.componentId === null || feat.componentId === undefined) return true;
    if (DDBDataUtils.findComponentByComponentId(ddb, feat.componentId)) return true;
    if (ddb.character.background?.definition?.grantedFeats?.find((f) => f.id === feat.componentId)) return true;

    for (const [key, choices] of Object.entries(ddb.character.choices ?? {})) {
      if (!choices) continue;
      if (!["feat", "background", "class", "item", "race"].includes(key)) continue;
      const match = (choices as IDDBChoiceEntry[]).some((choice) =>
        choice.componentId === feat.componentId
        && choice.componentTypeId === feat.componentTypeId
        && choice.optionValue === feat.definition.id,
      );
      if (match) return true;
    }

    if ((feat.definition.categories ?? []).some((c) => ["__DISPLAY_WITH_DATA_ORIGIN", "__DISGUISE_FEAT"].includes(c.tagName))) {
      return DDBDataUtils.validOptionalClassFeatures(ddb)
        .some((co) => (co.grantedFeats ?? []).some((gf: any) => gf.featIds.some((id: any) => id === feat.definition.id)));
    }

    return true;
  }

  static findComponentByComponentId(ddb: IDDBData, componentId: number): IDDBClassFeature | IDDBRacialTrait | undefined {
    let result: IDDBClassFeature | IDDBRacialTrait | undefined = undefined;

    ddb.character.classes.forEach((cls) => {
      const feature = cls.classFeatures.find((component) => component.definition.id === componentId);
      if (feature) result = feature;
    });

    const optionalClassFeature = ddb.classOptions.find((option) => option.id == componentId);
    if (optionalClassFeature && !result) {
      // An optional class feature is a bare definition; wrap it in a synthetic
      // IDDBClassFeature so consumers see the same { definition, levelScale } shape
      // as real class features. Do not mutate the shared classOptions element.
      let levelScale: IDDBClassFeatureLevelScale | null = null;
      if (optionalClassFeature.levelScales && optionalClassFeature.levelScales.length > 0) {
        const klass = ddb.character.classes.find((cls) => cls.definition.id === optionalClassFeature.classId);
        const klassLevel = klass ? klass.level : undefined;
        if (klassLevel) {
          const levelFilteredScales = optionalClassFeature.levelScales.filter((scale) => scale.level <= klassLevel);
          if (levelFilteredScales.length > 0) {
            levelScale = levelFilteredScales
              .reduce((previous: IDDBClassFeatureLevelScale, current: IDDBClassFeatureLevelScale) => {
                if (previous.level > current.level) return previous;
                return current;
              });
          }
        }
      }
      result = { definition: optionalClassFeature, levelScale };
    }

    if (!result) {
      const trait = DDBDataUtils.getFeatureFromOptionId(ddb, componentId, "race");
      if (trait) result = trait;
    }

    return result;
  }

  /**
   * Is this modifier granted by a class feature or class option with this name?
   * DDB points a modifier at its granting component with componentId/componentTypeId,
   * which may be a class feature (2014 subclass features), a chosen class option
   * (the 2024 Blessed Strikes choice), or an optional class feature definition.
   */
  static isModifierFromNamedFeature(ddb: IDDBData, mod: IModifiersMod, featureName: string): boolean {
    const classFeatureMatch = ddb.character.classes.some((klass) =>
      klass.classFeatures.some((feature) =>
        feature.definition.id === mod.componentId
        && feature.definition.entityTypeId === mod.componentTypeId
        && feature.definition.name === featureName,
      ),
    );
    if (classFeatureMatch) return true;

    const optionMatch = (ddb.character.options.class ?? []).some((option) =>
      option.definition.name === featureName
      && ((option.definition.id === mod.componentId && option.definition.entityTypeId === mod.componentTypeId)
        || (option.componentId === mod.componentId && option.componentTypeId === mod.componentTypeId)),
    );
    if (optionMatch) return true;

    return (ddb.classOptions ?? []).some((option) =>
      option.id === mod.componentId
      && option.entityTypeId === mod.componentTypeId
      && option.name === featureName,
    );
  }

  /**
   * Gets the levelscaling value for a feature
   * @param {*} feature
   * @returns {string}
   */
  static getExactScalingValue(feature: { levelScale?: IDDBClassFeatureLevelScale | null }) {
    const die = feature.levelScale?.dice ? feature.levelScale.dice : feature.levelScale?.die ? feature.levelScale.die : undefined;
    if (feature && feature.levelScale && feature.levelScale.fixedValue) {
      return feature.levelScale.fixedValue;
    } else if (die) {
      return die.diceString;
    } else {
      return "{{scalevalue-unknown}}";
    }
  }

  /**
   * The value a fixed-number levelScale list has at a class level, or null when the list carries a
   * die (DDB gives fixed scales an empty `dice` object too, so only a die size counts) or starts
   * above that level.
   */
  static fixedLevelScaleValueAt(levelScales: IDDBClassFeatureLevelScale[] | undefined | null, level: number): number | null {
    if (!levelScales?.length) return null;
    if (levelScales.some((s) => s.fixedValue === null || s.dice?.diceValue || s.die?.diceValue)) return null;
    const current = levelScales
      .filter((s) => s.level <= level)
      .sort((a, b) => b.level - a.level)[0];
    return current?.fixedValue ?? null;
  }

  /**
   * The class action whose uses a class feature's levelScales count: an action hanging off the
   * feature whose maxUses equals the scale value at the class level. A scale that measures
   * something else (an emanation size, temp HP) never matches its action's use count.
   */
  static levelScaleUsesAction(ddb: IDDBData, featDefinition: { id: number; levelScales?: IDDBClassFeatureLevelScale[] | null }, level: number): IDDBAction | undefined {
    const value = DDBDataUtils.fixedLevelScaleValueAt(featDefinition.levelScales, level);
    if (!value) return undefined;
    return (ddb.character.actions.class ?? []).find((action) =>
      action.componentId === featDefinition.id
      && action.limitedUse?.maxUses === value
      && !action.limitedUse?.useProficiencyBonus,
    );
  }

  static getScaleValueLink(ddb: IDDBData, featDefinition: TDDBFeatureMixinDefinitions, noDice = false) {
    const levelScales = "levelScales" in featDefinition ? featDefinition.levelScales : [];
    // only handles classes so far
    const klass = ddb.character.classes.find((cls) =>
      (cls.definition.id === featDefinition.classId
      || cls.subclassDefinition?.id === featDefinition.classId)
      && levelScales.length > 0
      && (!noDice
        || (noDice && !levelScales.every((s) => s.dice !== null && s.dice !== undefined))),
    );

    if (klass) {
      const featureScale = DICTIONARY.parsing.featureScaleValues[utils.nameString(featDefinition.name)];
      if (featureScale) {
        return `@scale.${DDBDataUtils.featureIdentifier(featDefinition.name, klass.definition.name)}.${featureScale}`;
      }
      let featureName = utils.referenceNameString(featDefinition.name);

      const special = findSpecialAdvancement(featDefinition.name);

      if (special && special.fixFunction?.name === "rename") {
        if (special.functionArgs?.identifier) {
          featureName = special.functionArgs.identifier as string;
        }
      }

      const klassName = klass.subclassDefinition && klass.subclassDefinition.id === featDefinition.classId
        ? DDBDataUtils.subclassIdentifierName(klass.subclassDefinition.name, {
          className: klass.definition.name,
          is2014: DDBSources.definitionIs2014(klass.definition),
        })
        : DDBDataUtils.classIdentifierName(klass.definition.name);
      return `@scale.${klassName}.${featureName}`;
    }

    return undefined;

  }

  static getScaleValueString(ddb: IDDBData, feature: TDDBScaleValueSource) {
    const componentId = "componentId" in feature ? feature.componentId : undefined;
    // each option list can be null in DDB data; a null entry would previously
    // survive .flat() and crash on .definition
    const classOption = [
      ...(ddb.character.options.race ?? []),
      ...(ddb.character.options.class ?? []),
      ...(ddb.character.options.feat ?? []),
    ].find((option) => option.definition.id === componentId);

    // A class feature arrives as its own { definition, levelScale } wrapper and carries no
    // componentId (only DDB actions do), so it is the scale source itself whenever it has a
    // current levelScale or any levelScales on the definition. Actions go through their
    // componentId to the feature they belong to.
    const definition = "definition" in feature ? feature.definition : undefined;
    const definitionScales = definition && "levelScales" in definition ? definition.levelScales : undefined;
    // an optional class feature (Quickened Healing, Favored Foe) is parsed from its bare
    // ddb.classOptions definition, which carries levelScales but no wrapper and no componentId
    const bareScales = !definition && "levelScales" in feature ? feature.levelScales : undefined;
    const isScaleSource = ("levelScale" in feature && Boolean(feature.levelScale))
      || (definitionScales?.length ?? 0) > 0
      || (bareScales?.length ?? 0) > 0;
    let feat: IDDBClassFeature | IDDBRacialTrait | undefined = isScaleSource
      ? feature as IDDBClassFeature
      : componentId != null
        ? DDBDataUtils.findComponentByComponentId(ddb, componentId)
        : undefined;
    if (!feat && foundry.utils.hasProperty(feature, "flags.ddbimporter.dndbeyond.choice")) {
      const componentId = foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.choice.componentId") as number;
      feat = DDBDataUtils.findComponentByComponentId(ddb, componentId);
    }
    if (!feat && classOption) {
      feat = DDBDataUtils.findComponentByComponentId(ddb, classOption.componentId);
    }
    if (!feat) {
      logger.debug("no scale value for ", feature);
      return { name: undefined, value: undefined, rollable: false, dice: false, current: null };
    }
    const featDefinition = "definition" in feat ? feat.definition : feat as TDDBFeatureMixinDefinitions;
    const scaleValue = DDBDataUtils.getScaleValueLink(ddb, featDefinition);
    if (scaleValue) {
      return {
        name: foundry.utils.getProperty(feat, "definition.name") ?? foundry.utils.getProperty(feat, "name"),
        value: scaleValue,
        rollable: DDBDataUtils.isRollableScale(featDefinition),
        dice: DDBDataUtils.isDiceScale(featDefinition),
        // the current level's number, so a dice-count scale can stand in for an action's dice count
        current: ("levelScale" in feat ? feat.levelScale?.fixedValue : null) ?? null,
      };
    }
    // final fallback if scale value extraction fails
    return {
      name: foundry.utils.getProperty(feat, "definition.name") ?? foundry.utils.getProperty(feat, "name"),
      value: DDBDataUtils.getExactScalingValue(feat as { levelScale?: IDDBClassFeatureLevelScale | null }),
      rollable: true,
      dice: true,
      current: null,
    };
  }

  /**
   * Whether a feature's scale value can sit in a roll formula. A scale whose levelScales carry
   * only descriptions (Spectral Guide's "CR 1/2") becomes a dnd5e string scale, and a string such
   * as "CR 4" fails to parse as a damage formula. A non-rename special advancement may rebuild the
   * scale as dice or a number, so it is trusted.
   */
  static isRollableScale(featDefinition: TDDBFeatureMixinDefinitions): boolean {
    const levelScales = "levelScales" in featDefinition ? featDefinition.levelScales ?? [] : [];
    const hasValues = levelScales.some((scale) => {
      const die = scale.dice ?? scale.die;
      return Boolean(die?.diceString)
        || (die?.fixedValue != null && String(die.fixedValue) !== "")
        || (scale.fixedValue != null && String(scale.fixedValue) !== "");
    });
    if (hasValues) return true;
    const special = findSpecialAdvancement(featDefinition.name);
    if (!special) return false;
    const fixes = [special.fixFunction, ...(special.fixFunctions ?? []).map((f) => f.fn)];
    return fixes.some((fn) => fn && fn.name !== "rename");
  }

  /**
   * Whether a rollable scale is dice rather than a plain number. A scale whose levelScales carry
   * values but no dice (maneuvers known, stances known) is a count, and an action under that
   * feature should roll its own dice instead. Scales a special advancement rebuilds are trusted as
   * dice, as before.
   */
  static isDiceScale(featDefinition: TDDBFeatureMixinDefinitions): boolean {
    const levelScales = "levelScales" in featDefinition ? featDefinition.levelScales ?? [] : [];
    const withValues = levelScales.filter((scale) => {
      const die = scale.dice ?? scale.die;
      return Boolean(die?.diceString)
        || (die?.fixedValue != null && String(die.fixedValue) !== "")
        || (scale.fixedValue != null && String(scale.fixedValue) !== "");
    });
    if (withValues.length === 0) return true;
    return withValues.some((scale) => Boolean((scale.dice ?? scale.die)?.diceString));
  }

  /**
   * Under the 2024 rules every caster prepares spells, but DDB only sends levelPreparedSpellMaxes
   * for the classes that prepared in 2014 (Cleric, Druid, Wizard, Artificer). The Bard, Paladin,
   * Ranger, Sorcerer and Warlock (and third-party classes such as the Magus) carry their Prepared
   * Spells column as levelSpellKnownMaxes and flag a chosen spell countsAsKnownSpell, not prepared.
   */
  static knownColumnIsPrepared(spellRules: IDDBSpellRules | null | undefined, is2014: boolean): boolean {
    if (is2014 || !spellRules) return false;
    if ((spellRules.levelPreparedSpellMaxes ?? []).filter((a) => a).length > 1) return false;
    return (spellRules.levelSpellKnownMaxes ?? []).filter((a) => a).length > 1;
  }

  /**
   * The feature's `system.identifier`: its slugged name, with the class identifier appended for a
   * feature that several classes grant under one name and that dnd5e content tells apart
   * (`channel-divinity-cleric`, `channel-divinity-paladin`), so a multiclass character does not end
   * up with two items, uses pools or `@scale` entries sharing one identifier.
   */
  static featureIdentifier(name: string, className?: string | null): string {
    const baseName = utils.nameString(name).replace(/^\d+: /, "").trim();
    const override = DICTIONARY.parsing.featureIdentifierOverrides[baseName]
      ?? (className ? DICTIONARY.parsing.featureIdentifier2014ClassRenames[DDBDataUtils.baseClassName(className)]?.[baseName] : undefined);
    if (override) return override;
    const prefix = DICTIONARY.parsing.featureIdentifierStrippedPrefixes.find((p) => baseName.startsWith(p));
    const identifier = utils.referenceNameString((prefix ? baseName.slice(prefix.length) : name).toLowerCase());
    if (!className) return identifier;
    if (!DICTIONARY.parsing.classSuffixedFeatureIdentifiers.includes(baseName)) return identifier;
    // a class built from a core one keeps that class's suffix (the WoW Priest's Channel Divinity is
    // `channel-divinity-cleric`), so the enrichers' `@scale.channel-divinity-cleric` reads resolve
    return `${identifier}-${DDBDataUtils.classIdentifierName(DDBDataUtils.baseClassName(className))}`;
  }

  /**
   * The core class a DDB class is built from, for classes DDB ships under their own name (the World
   * of Warcraft Shaman is the Barbarian, see DICTIONARY.parsing.classBaseNames). Any other class
   * returns its own name, trimmed: DDB names the WoW Rogue "Rogue " with a trailing space.
   */
  static baseClassName(className: string | null | undefined): string {
    const name = (className ?? "").trim();
    return DICTIONARY.parsing.classBaseNames[name] ?? name;
  }

  /**
   * The core or book subclass a DDB subclass reprints under another name (the WoW "Subtlety
   * Specialization" Rogue is the Soulknife), or the subclass's own name.
   */
  static baseSubclassName(className: string | null | undefined, subclassName: string | null | undefined): string {
    const name = (subclassName ?? "").trim();
    return DICTIONARY.parsing.subclassBaseNames[`${(className ?? "").trim()}|${name}`] ?? name;
  }

  /**
   * The id of the Cast activity a feature gets for a spell it grants (AdvancementHelper), stable
   * across imports, so an enchantment can change that one cast (Greater Mark of Healing's uses).
   */
  static grantedCastActivityId(spellName: string, featureName: string): string {
    return utils.namedIDStub(featureName, {
      prefix: utils.namedIDStub(spellName, { prefix: "gr", length: 12 }),
    });
  }

  static classIdentifierName(className: string) {
    let result = utils.referenceNameString(className.split("(")[0].trim());
    const removals = [
      "circle-of-the-", "circle-of-",
      "path-of-the-", "path-of-",
      "warrior-of-the-", "warrior-of-",
      "oath-of-the-", "oath-of-",
      "college-of-the-", "college-of-",
      "-domain",
      "-sorcery",
      "-patron",
    ];
    for (const remove of removals) {
      if (result.includes(remove)) {
        result = result.replace(remove, "");
        break;
      }
    }

    // console.warn(`classIdentifierName: ${className} -> ${result}`);

    return result;
  }

  /**
   * Suffixes the SRD form appends to every subclass of a class, keyed by class identifier. dnd5e
   * 6.1's SRD names the warlock subclass `fiend-patron`, and the newer official modules
   * (`undead-patron`, `vestige-patron`) follow it, so 2024 patrons always end in `-patron`. The
   * 2014 content keeps the name alone (`the-fiend`, `the-genie`).
   */
  static SRD_SUBCLASS_IDENTIFIER_SUFFIXES: Record<string, string> = {
    warlock: "patron",
  };

  /**
   * The identifier for a subclass named as on DDB ("Circle of the Land", "Moon Domain (TCSR)").
   *
   * dnd5e 6.1's SRD keeps the whole name and drops only the words "of" and "the" (`circle-land`,
   * `college-lore`, `fiend-patron`, `warrior-open-hand`), and migrates `moon` to `circle-moon`.
   * The 2014 content keeps every word (`circle-of-the-land`, `the-fiend`, `way-of-the-open-hand`),
   * bar the Tasha's subclasses in DICTIONARY.parsing.subclassIdentifier2014Overrides. Before 6.1
   * the importer strips the order prefix and suffix instead (`land`, `lore`, `fiend`) for both
   * rulesets, which actors imported then still carry. `srd` picks the form; by default it follows
   * the running dnd5e version. `is2014` is the ruleset of the subclass's class (a Tasha's subclass
   * on the 2024 Druid takes the 2024 form). `className` (the parent class as named on DDB) adds
   * the class suffix from SRD_SUBCLASS_IDENTIFIER_SUFFIXES to the 2024 form. A subclass in
   * DICTIONARY.parsing.subclassIdentifierOverrides takes that identifier in every form.
   */
  static subclassIdentifierName(
    subclassName: string,
    { srd, className, is2014 = false }: { srd?: boolean; className?: string | null; is2014?: boolean } = {},
  ): string {
    const baseName = subclassName.split("(")[0].trim();
    const override = DICTIONARY.parsing.subclassIdentifierOverrides[baseName];
    if (override) return override;
    const useSrd = srd ?? SystemHelpers.dnd5eSupports("srdSubclassIdentifiers");
    if (!useSrd) return DDBDataUtils.classIdentifierName(subclassName);
    const slug = utils.referenceNameString(baseName);
    if (is2014) return DICTIONARY.parsing.subclassIdentifier2014Overrides[baseName] ?? slug;
    const words = slug.split("-").filter((word) => word !== "of" && word !== "the");
    const suffix = className
      ? DDBDataUtils.SRD_SUBCLASS_IDENTIFIER_SUFFIXES[DDBDataUtils.classIdentifierName(className)]
      : undefined;
    if (suffix && words.at(-1) !== suffix) words.push(suffix);
    return words.join("-");
  }

  /**
   * Every identifier a subclass may carry on an actor: the form this dnd5e version writes first,
   * then the others, for checks that must also match actors imported under another version. A
   * 2014 class's subclass adds its whole-name form; those imported on 6.1 before it carry the
   * 2024 one. The last is the pre-6.1 form before any override (`graviturgy-magic`).
   */
  static subclassIdentifierNames(
    subclassName: string,
    { className, is2014 = false }: { className?: string | null; is2014?: boolean } = {},
  ): string[] {
    const current = DDBDataUtils.subclassIdentifierName(subclassName, { className, is2014 });
    const srd = DDBDataUtils.subclassIdentifierName(subclassName, { srd: true, className });
    const srd2014 = is2014 ? [DDBDataUtils.subclassIdentifierName(subclassName, { srd: true, className, is2014 })] : [];
    const legacy = DDBDataUtils.classIdentifierName(subclassName);
    return [...new Set([current, ...srd2014, srd, legacy])];
  }

  static getClassFeature({ ddbData, featureName, className = null, subClassName = null } : {
    ddbData: IDDBData;
    featureName: string;
    className?: string | null;
    subClassName?: string | null;
  }): IDDBClassFeature | undefined {
    for (const klass of ddbData.character.classes) {
      // a class built from a core class (the World of Warcraft Warrior from the Fighter) counts as it
      if (className !== null && klass.definition.name !== className
        && DDBDataUtils.baseClassName(klass.definition.name) !== className) continue;
      if (subClassName !== null && klass.subclassDefinition?.name !== subClassName
        && DDBDataUtils.baseSubclassName(klass.definition.name, klass.subclassDefinition?.name) !== subClassName) continue;
      const feature = klass.classFeatures.find((f) =>
        f.definition.name === featureName && klass.level >= f.definition.requiredLevel,
      );
      if (feature) return feature;
    }

    return undefined;
  }

  static hasClassFeature({ ddbData, featureName, className = null, subClassName = null } : {
    ddbData: IDDBData;
    featureName: string;
    className?: string | null;
    subClassName?: string | null;
  }) {
    return DDBDataUtils.getClassFeature({ ddbData, featureName, className, subClassName }) !== undefined;
  }

  static hasSpeciesTrait({ ddbData, traitName } : { ddbData: IDDBData; traitName: string }) {
    return ddbData.character.race.racialTraits.some((trait) => trait.definition.name === traitName);
  }

  static hasSubClass({ ddbData, subClassName } : { ddbData: IDDBData; subClassName: string }) {
    return ddbData.character.classes.some((klass) =>
      klass.subclassDefinition?.name === subClassName,
    );
  }

  /**
   * Retrieves a list of character choices based on the provided parameters.
   *
   * @param {object} params The parameters for retrieving choices.
   * @param {IDDBData} params.ddb The DDB data object containing character information.
   * @param {string} params.type The type of choice to retrieve.
   * @param {object} params.feat The feature object used to identify the choice.
   * @param {boolean} [params.selectionOnly=true] Whether to return only selections.
   * @param {boolean} [params.filterByParentChoice=false] Whether to filter choices by parent choice ID.
   * @param {string|null} [params.parentChoiceId=null] The parent choice ID to filter by, if applicable.
   *
   * @returns {IDDBChoiceResult[]} An array of choice objects, each representing a valid choice option.
   */
  static getChoices(
    { ddb, type, feat, selectionOnly = true, filterByParentChoice = false,
      parentChoiceId = null } : {
      ddb: IDDBData;
      type: ICoreSourceTypes;
      feat: TDDBFeatureMixinDefinitions | IDDBRacialTrait | IDDBRacialTraitDefinition;
      selectionOnly?: boolean;
      filterByParentChoice?: boolean;
      parentChoiceId?: string | null;
    },
  ): IDDBChoiceResult[] {
    let id = null;
    if ("id" in feat && feat.id) {
      id = feat.id;
    } else if ("definition" in feat && feat.definition.id) {
      id = feat.definition.id;
    }

    const featDefinition: IDDBFeatureDefinitionKindFields
      = "definition" in feat ? feat.definition : feat;
    // const id = feat.id ? feat.id : feat.definition.id ? feat.definition.id : null;
    //  const featDefinition = feat.definition ? feat.definition : feat;

    // console.warn("getChoices", {
    //   id,
    //   type,
    //   feat,
    //   selectionOnly,
    //   featDefinition,
    // });

    if (ddb.character.choices[type] && Array.isArray(ddb.character.choices[type])) {
      // find a choice in the related choices-array
      const choices = ddb.character.choices[type].filter((characterChoice) =>
        characterChoice.componentId
        && characterChoice.componentId === id
        && (!filterByParentChoice
          || (filterByParentChoice && characterChoice.parentChoiceId === parentChoiceId)),
      );

      if (choices) {
        const choiceDefinitions = ddb.character.choices.choiceDefinitions;

        const validChoices = choices
          .filter(
            (choice) => {
              const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
              const validOption = optionChoice && optionChoice.options.find((option) => option.id === choice.optionValue);
              return validOption;
            });

        // console.warn("choices", {
        //   validChoices,
        //   choiceDefinitions,
        //   choices,
        // });

        if (!selectionOnly && validChoices.length > 0) {
          const results = [];
          for (const choice of validChoices) {
            const optionChoice = choiceDefinitions.find((selection) =>
              selection.id === `${choice.componentTypeId}-${choice.type}`,
            );
            // validChoices filtering guarantees a definition match exists
            if (!optionChoice) continue;
            const options: IDDBChoiceResult[] = optionChoice.options
              .filter((option) => choice.optionIds.length === 0 || choice.optionIds.includes(option.id))
              .map((option) => {
                // mergeObject's InsertKeys inference does not line up with
                // IDDBChoiceResult (which also declares optionComponentId as
                // number while non-option results carry null at runtime)
                const choiceOption = foundry.utils.mergeObject(foundry.utils.deepClone(option), {
                  componentId: choice.componentId,
                  componentTypeId: choice.componentTypeId,
                  choiceId: choice.id,
                  optionId: option.id,
                  optionComponentId: null,
                  parentChoiceId: choice.parentChoiceId,
                  subType: choice.subType,
                  type: type,
                  choiceType: choice.type,
                  wasOption: false,
                }) as unknown as IDDBChoiceResult;
                return choiceOption;
              });
            // console.warn("validChoice Options", {
            //   choice,
            //   optionChoice,
            //   options,
            // });
            results.push(...options);
          }
          if (results.length > 0) return results;
        }

        const options: IDDBChoiceResult[] = [];
        for (const choice of validChoices) {
          const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
          // validChoices filtering guarantees a definition match exists
          if (!optionChoice) continue;
          const option = optionChoice.options
            .filter((option) => choice.optionIds.length === 0 || choice.optionIds.includes(option.id))
            .find((option) => option.id === choice.optionValue);
          if (!option) {
            // possible when optionIds excludes the selected optionValue; this
            // previously crashed mergeObject with an undefined original
            logger.warn("getChoices: selected option not found in choice definition options", { choice, optionChoice });
            continue;
          }
          // mergeObject's InsertKeys inference does not line up with
          // IDDBChoiceResult (which also declares optionComponentId as number
          // while non-option results carry null at runtime)
          const choiceOption = foundry.utils.mergeObject(foundry.utils.deepClone(option), {
            optionId: option.id,
            optionComponentId: null,
            componentId: choice.componentId,
            componentTypeId: choice.componentTypeId,
            choiceId: choice.id,
            parentChoiceId: choice.parentChoiceId,
            subType: choice.subType,
            type: type,
            choiceType: choice.type,
            wasOption: false,
          }) as unknown as IDDBChoiceResult;
          options.push(choiceOption);
        }

        if (options.length > 0) {
          // console.warn("returning options", {
          //   options,
          // });
          return options;
        }

        const typeOptions = ddb.character.options[type];
        if (typeOptions && typeOptions.length > 0) {
          // if it is a choice option, try and see if the mod matches
          const optionMatch: IDDBChoiceResult[] = typeOptions
            .filter(
              (option) =>
                // id match
                (!featDefinition.componentTypeId && !featDefinition.entityTypeId && id == option.componentId)
                || (!featDefinition.componentTypeId
                  && foundry.utils.hasProperty(featDefinition, "entityTypeId")
                  && featDefinition.entityTypeId == option.componentTypeId
                  && id == option.componentId
                ),
              // && // the choice id matches the option componentID
              // (featDefinition.componentTypeId == option.componentTypeId || // either the choice componenttype and optiontype match or
              //   featDefinition.componentTypeId == option.definition.entityTypeId) && // the choice componentID matches the option definition entitytypeid
              // option.componentTypeId == featDefinition.entityTypeId
            )
            .map((option) => {
              const result: IDDBChoiceResult = {
                id: option.definition.id,
                entityTypeId: option.definition.entityTypeId,
                label: option.definition.name,
                description: option.definition.description,
                componentId: option.componentId,
                componentTypeId: option.componentTypeId,
                choiceId: null,
                sourceId: option.definition.sourceId ?? null,
                parentChoiceId: null,
                subType: `${type}-option`,
                type: type,
                wasOption: true,
                optionId: option.definition.id,
                optionComponentId: option.componentId,
              };
              return result;
            });

          // console.warn("optionMatch", {
          //   optionMatch,
          // });
          if (optionMatch.length > 0) return optionMatch;
        }
      }
    }
    // we could not determine if there are any choices left
    return [];
  }

  static getComponentIdFromOptionValue(ddb: IDDBData, type: IActionTypes, optionId: number | string) {
    if (ddb.character?.choices && ddb.character.choices[type] && Array.isArray(ddb.character.choices[type])) {
      // find a choice in the related choices-array
      const choice = ddb.character.choices[type].find(
        (characterChoice) => characterChoice.optionValue && characterChoice.optionValue === optionId,
      );
      if (choice) return choice.componentId;
    }
    // we could not determine if there are any choices left
    return undefined;
  }

  static determineActualFeatureId(ddb: IDDBData, featureId: number, type: IActionTypes = "class") {
    const optionalFeatureReplacement = ddb.character?.optionalClassFeatures
      ? ddb.character.optionalClassFeatures
        .filter((f) => f.classFeatureId === featureId && f.affectedClassFeatureId)
        .map((f) => f.affectedClassFeatureId)
      : [];
    // are we dealing with an optional class feature?
    const choiceFeature = DDBDataUtils.getComponentIdFromOptionValue(ddb, type, featureId);

    const additionalFeature = ddb.character?.optionalClassFeatures
      ? ddb.character.optionalClassFeatures
        .filter((f) => f.classFeatureId === featureId && !f.affectedClassFeatureId)
        .map((f) => f.classFeatureId)
      : [];


    // console.warn("determineActualFeatureId", {
    //   featureId,
    //   optionalFeatureReplacement,
    //   choiceFeature,
    //   additionalFeature,
    // });

    if (choiceFeature) {
      const choiceOptionalFeature = ddb.character.optionalClassFeatures
        .filter((f) => f.classFeatureId === choiceFeature)
        .map((f) => f.affectedClassFeatureId);
      if (choiceOptionalFeature && choiceOptionalFeature.length > 0) {
        return choiceOptionalFeature[0];
      }
    } else if (optionalFeatureReplacement && optionalFeatureReplacement.length > 0) {
      logger.debug(`Feature ${featureId} is replacing ${optionalFeatureReplacement[0]}`);
      return optionalFeatureReplacement[0];
    } else if (additionalFeature && additionalFeature.length > 0) {
      logger.debug(`Feature ${featureId} is additional to ${additionalFeature[0]}`);
      return additionalFeature[0];
    }

    return featureId;
  }

  static findSubClassByFeatureId(ddb: IDDBData, featureId: number): IDDBClass | undefined {
    // optional class features need this filter, as they replace existing features
    const featId = DDBDataUtils.determineActualFeatureId(ddb, featureId);
    logger.debug(`Finding subclass featureId ${featureId} with featId ${featId}`);

    const klass = ddb.character.classes.find((cls) => {
      const classFeatures = cls.definition.classFeatures;
      if (!cls.subclassDefinition) return false;
      if (!cls.subclassDefinition.classFeatures) return false;

      const subClassFeatures = cls.subclassDefinition.classFeatures.filter((f) =>
        !classFeatures.some((cf) => cf.id === f.id),
      );

      return subClassFeatures.some((feature) => feature.id === featId);
    });
    if (klass) return klass;
    // an option's actions name the option as their component (the Soulknife's Psychic Blades
    // (Dexterity) attacks), so look up the feature that offers it
    const option = ddb.character.options.class?.find((option) => option.definition.id == featureId);
    if (option && option.componentId != featureId) {
      return DDBDataUtils.findSubClassByFeatureId(ddb, option.componentId);
    }
    return undefined;
  }

  static findClassByFeatureId(ddb: IDDBData, featureId: number): IDDBClass | undefined {
    // optional class features need this filter, as they replace existing features
    const featId = DDBDataUtils.determineActualFeatureId(ddb, featureId);
    logger.verbose(`Finding featureId ${featureId} with featId ${featId}`);

    let klass = ddb.character.classes.find((cls) => {
      const classFeatures = cls.classFeatures;
      const featureMatch = classFeatures.find((feature) => feature.definition.id === featId);

      if (featureMatch) {
        return true;
      } else {
        // if not in global class feature list lets dig down
        let classFeaturesDef = cls.definition.classFeatures;
        if (cls.subclassDefinition && cls.subclassDefinition.classFeatures) {
          classFeaturesDef = classFeaturesDef.concat(cls.subclassDefinition.classFeatures);
        }
        return classFeaturesDef.some((feature) => feature.id === featId);
      }
    });
    // try class option lookup
    if (!klass) {
      const option = ddb.character.options.class?.find((option) => option.definition.id == featureId);
      if (option) {
        klass = ddb.character.classes.find((cls) => cls.classFeatures.find((feature) => feature.definition.id == option.componentId));
      }
      if (option && !klass && ddb.classOptions) {
        const classOption = ddb.classOptions.find((cOption) => cOption.id == option.componentId);
        if (classOption) {
          klass = ddb.character.classes.find((cls) => cls.definition.id === classOption.classId);
        }
      }
    }
    // class option lookups
    if (!klass && ddb.classOptions) {
      const classOption = ddb.classOptions.find((option) => option.id == featureId);
      if (classOption) {
        klass = ddb.character.classes.find((cls) => cls.definition.id == classOption.classId);
      }
    }
    if (klass) {
      logger.verbose(`Class ${klass.definition.name} found for ${featureId} with featId ${featId}`);
    } else {
      logger.debug(`Class not found for ${featureId}`);
    }

    return klass;
  }

  static findMatchedDDBItem(item: I5eItemData, ownedItems: TImporterItem[], existingMatchedItems: TImporterItem[] | I5eItemData[] = []) : TImporterItem | undefined {
    const itemId = foundry.utils.getProperty(item, "flags.ddbimporter.id");
    const itemDefinitionId = foundry.utils.getProperty(item, "flags.ddbimporter.definitionId");
    return ownedItems.find((owned) => {
      const ownedId = foundry.utils.getProperty(owned, "flags.ddbimporter.id");
      // have we already matched against this id? lets not double dip
      const existingMatch = existingMatchedItems.find((matched) => {
        return foundry.utils.getProperty(owned, "flags.ddbimporter.id") === foundry.utils.getProperty(matched, "flags.ddbimporter.id");
      });
      if (existingMatch) return false;
      // the simple match
      const simpleMatch
        = item.name === owned.name
        && item.type === owned.type
        && itemId === ownedId;
      const definitionIdMatch
        = foundry.utils.hasProperty(item, "flags.ddbimporter.definitionId")
        && foundry.utils.hasProperty(owned, "flags.ddbimporter.id")
        && itemId === ownedId
        && itemDefinitionId === foundry.utils.getProperty(owned, "flags.ddbimporter.definitionId");
      // account for choices in ddb
      const isChoice
        = foundry.utils.hasProperty(item, "flags.ddbimporter.dndbeyond.choice.choiceId")
        && foundry.utils.hasProperty(owned, "flags.ddbimporter.dndbeyond.choice.choiceId");
      const choiceMatch = isChoice
        ? item.flags.ddbimporter.dndbeyond.choice.choiceId
          === owned.flags.ddbimporter.dndbeyond.choice.choiceId
        : true;
      // force an override
      const overrideDetails = foundry.utils.getProperty(owned, "flags.ddbimporter.overrideItem") as IDDBImporterFlagsOverrideItem;
      const overrideMatch
        = overrideDetails
        && item.name === overrideDetails.name
        && item.type === overrideDetails.type
        && item.flags?.ddbimporter?.id === overrideDetails.ddbId;

      return ((simpleMatch || definitionIdMatch) && choiceMatch) || overrideMatch;
    });
  }


  // TO DO: this ignores charges
  // DDB resetType 4 ("Other") and consumable-style resets have no rest period;
  // emitting a recovery entry with an empty period produces junk on the sheet
  static #recoveryForReset(resetType: IResetType | undefined): I5eSystemLimitedUsesRecovery[] {
    if (!resetType?.value) return [];
    return [{ period: resetType.value, type: "recoverAll", formula: undefined }];
  }

  /** Feature text that floors an ability-modifier use count at one. */
  static MINIMUM_ONCE = /minimum of (?:once|one|1)\b|\(minimum (?:of )?(?:once|one|1)\)/i;

  /**
   * A feature limiting itself to once per rest: "Once you use this feature, you can't use it again
   * until you finish a Long Rest", "After you do so, you can't do so again until you finish a Short or
   * Long Rest", "You can't use this feature again until you finish a Long Rest", "you must finish a Long
   * Rest before you can do so again". The object must be the feature as a whole: "use that benefit
   * again" limits one benefit of several, "use this feature on it again" limits a target, and "but you
   * can't do so again" limits one thing the feature lets you do, so none of them match.
   */
  static DESCRIPTION_REST_LIMITS = [
    /\b(?:once you(?:'ve)?|after) (?<lead>[^.;:]{1,90}?),? you (?:can't|cannot) (?:use (?:it|this (?:feature|trait|benefit|ability|feat|action)|the (?:feature|trait|action))|do so)(?: in this way)? again until you finish an? (?<rest>short or long|short|long) rest\b/i,
    /\bwhen you use this (?:feature|trait|benefit), you (?:can't|cannot) use it again until you finish an? (?<rest>short or long|short|long) rest\b/i,
    /(?:^|[.!?] )you (?:can't|cannot) (?:use this (?:feature|trait|benefit)|do so) again until you finish an? (?<rest>short or long|short|long) rest\b/i,
    /\byou must finish an? (?<rest>short or long|short|long) rest before you can (?:use (?:it|this (?:feature|trait|benefit|ability|feat))|do so) again\b/i,
  ];

  /**
   * "...until you finish a Long Rest unless you expend a spell slot (of level 2+)": the feature can be
   * used again by spending a spell slot instead of its use. "...unless you expend a level 5 spell slot
   * (no action required) to restore your use of it", like the 2024 "You can also restore your use of it
   * by expending a level 5 spell slot", spends the slot to get the use back instead.
   */
  static DESCRIPTION_SLOT_ALTERNATIVES = [
    /\bagain until you finish an? (?:short or long|short|long) rest,? unless you (?:expend|spend|use) (?:a|one) (?:(?<ordinal>\d)(?:st|nd|rd|th)[- ]level |level (?<plus>\d)\+? )?spell slot(?: of (?:(?<ofOrdinal>\d)(?:st|nd|rd|th) level|level (?<ofLevel>\d)) or higher)?(?<restore>[^.]*?\bto (?:restore|regain) (?:your|the|a) use of)?/i,
    /\byou can (?:also )?restore (?:your|the) use of (?:it|this (?:feature|trait|benefit)) by expending (?:a|one) (?:(?<ordinal>\d)(?:st|nd|rd|th)[- ]level |level (?<plus>\d)\+? )?spell slot(?<restore>)/i,
  ];

  /**
   * "...until you finish a Long Rest unless you expend two uses of your Rage (no action required) to
   * restore your use of it", "...unless you gain 1 Exhaustion level ... to restore your use of it", and
   * the 2024 "You can also restore your use of it by expending one use of your Rage". Point pools
   * ("three Risk Dice", "4 Focus Points") name no feature, so they are left to enrichers.
   */
  static DESCRIPTION_RESTORE_ALTERNATIVES = [
    /\bagain until you finish an? (?:short or long|short|long) rest,? unless you (?:(?:expend|spend) (?<count>a|an|one|two|three|four|five|\d+) uses? of (?:your|the) (?<resource>[A-Z][\w' ]{1,40}?)|gain (?<exhaustion>a|an|one|two|three|\d+) (?:levels? of exhaustion|exhaustion levels?))(?: \([^)]*\))? to (?:restore|regain) (?:your|the|a) use of (?:it|this (?:feature|trait|benefit))/i,
    /\byou can (?:also )?restore (?:your|the) use of (?:it|this (?:feature|trait|benefit)) by (?:expending (?<count>a|an|one|two|three|\d+) uses? of (?:your|the) (?<resource>[A-Z][\w' ]{1,40}?)(?: dice| die)?|gaining (?<exhaustion>a|an|one|two|three|\d+) (?:levels? of exhaustion|exhaustion levels?))(?= \(|[.,])/i,
  ];

  /** Plain sentence text of a DDB description, for the limit readers above. */
  static limitText(description: string): string {
    return (description ?? "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&(?:rsquo|lsquo|#8217|#8216|#39|apos);/g, "'")
      .replace(/&nbsp;|&#160;/g, " ")
      .replace(/&amp;/g, "&")
      // DDB tooltip markup: [rules]Long Rest[/rules], [rules]Short Rest;Short[/rules]
      .replace(/\[(\w+)\]([^[;]*?)(?:;[^[]*?)?\[\/\1\]/g, "$2")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ");
  }

  /**
   * One use per rest when the text limits the whole feature to once per Short or Long Rest and DDB
   * tracks no uses for it. Casting limits are left to the spell grant parser, which puts them on the
   * spell advancement.
   */
  static getDescriptionLimitedUses(description: string): I5eSystemLimitedUses | null {
    const match = DDBDataUtils.getDescriptionLimitSentence(description);
    if (!match?.groups) return null;
    // a second use count ("a number of times equal to your Proficiency Bonus") means the benefits
    // are limited separately, so one use for the whole feature would be wrong
    if ((/\ba number of times equal to\b|\b(?:two|three|four|five) times\b/i).test(DDBDataUtils.limitText(description))) return null;
    const rest = (match.groups.rest ?? "").toLowerCase();
    const period: TLimitedUsePeriod = rest.startsWith("short") ? "sr" : "lr";
    return {
      spent: 0,
      max: "1",
      recovery: [{ period, type: "recoverAll", formula: undefined }],
    };
  }

  /** The clause of a description that limits the whole feature to once per rest, if any. */
  static getDescriptionLimitSentence(description: string): RegExpExecArray | null {
    const text = DDBDataUtils.limitText(description);
    // the lead clause, or for a bare "You can't do so again" the sentence before it, says what is
    // limited: "Once you cast the spell with this feature", "You can cast your arcanum spell once"
    const castLimit = (result: RegExpExecArray): boolean => (result.groups?.lead !== undefined
      ? (/\b(?:cast|spells?)\b/i).test(result.groups.lead)
      : (/\bcast\b/i).test(text.slice(0, result.index).split(/(?<=[.!?])\s+/).slice(-2).join(" ")));
    const match = DDBDataUtils.DESCRIPTION_REST_LIMITS
      .map((pattern) => pattern.exec(text))
      .find((result): result is RegExpExecArray => Boolean(result?.groups) && !castLimit(result!));
    return match ?? null;
  }

  /**
   * The lowest spell slot level a "unless you expend a spell slot" clause accepts, and whether the
   * slot restores the feature's use rather than paying for one use. Null when the text offers no
   * spell slot alternative.
   */
  static getDescriptionSlotAlternative(description: string): { level: number; restore: boolean } | null {
    const text = DDBDataUtils.limitText(description);
    const match = DDBDataUtils.DESCRIPTION_SLOT_ALTERNATIVES.map((pattern) => pattern.exec(text)).find(Boolean);
    if (!match) return null;
    const { ordinal, plus, ofOrdinal, ofLevel, restore } = match.groups ?? {};
    return { level: Number(ordinal ?? plus ?? ofOrdinal ?? ofLevel ?? 1), restore: restore !== undefined };
  }

  /**
   * A cost that restores a once-per-rest feature's use: uses of another feature (by its name, linked
   * after import like other named consumption targets) or levels of Exhaustion. Null when the text
   * offers none.
   */
  static getDescriptionRestoreAlternative(description: string): { resource: string | null; count: number } | null {
    const text = DDBDataUtils.limitText(description);
    const match = DDBDataUtils.DESCRIPTION_RESTORE_ALTERNATIVES.map((pattern) => pattern.exec(text)).find(Boolean);
    if (!match?.groups) return null;
    const words: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 };
    const amount = (value: string) => words[value.toLowerCase()] ?? Number(value);
    if (match.groups.exhaustion) return { resource: null, count: amount(match.groups.exhaustion) };
    return { resource: match.groups.resource.trim(), count: amount(match.groups.count) };
  }

  static getLimitedUses({ data, description = "", scaleValue = null } : IDDBDataUtilsLimitedUses): I5eSystemLimitedUses | null {
    let resetType: IResetType | undefined;

    if (foundry.utils.hasProperty(data, "resetType")) {
      resetType = DICTIONARY.resets.find((type) => type.id === data?.resetType);
    }

    if (!resetType) {
      const resetTypeRegex = /(?:(Short) or )?(Long) Rest/ig;
      const match = resetTypeRegex.exec(description);
      if (match && match[1]) {
        resetType = DICTIONARY.resets.find((type) => type.id === match[1]);
      } else if (match && match[2]) {
        resetType = DICTIONARY.resets.find((type) => type.id === match[2]);
      }
    }

    if (
      data
      && ("maxUses" in data || "statModifierUsesId" in data || "useProficiencyBonus" in data)
      && (
        ("maxUses" in data && data.maxUses)
        || ("statModifierUsesId" in data && data.statModifierUsesId)
        || ("useProficiencyBonus" in data && data.useProficiencyBonus)
      )
    ) {
      let maxUses: string | number = ("maxUses" in data && data.maxUses && data.maxUses !== -1) ? data.maxUses : 0;
      const statModifierUsesId = foundry.utils.getProperty(data, "statModifierUsesId");
      if (statModifierUsesId) {
        const ability = DICTIONARY.actor.abilities.find((ability) => ability.id === statModifierUsesId)?.value;

        if (!ability) {
          logger.warn(`getLimitedUses: unknown stat modifier uses id ${statModifierUsesId}`, { data });
        } else if (maxUses === 0) {
          maxUses = `@abilities.${ability}.mod`;
        } else {
          const operator = "operator" in data ? data.operator : undefined;
          switch (operator) {
            case 2:
              maxUses = `${maxUses} * @abilities.${ability}.mod`;
              break;
            case 1:
            default:
              maxUses = `${maxUses} + @abilities.${ability}.mod`;
          }
        }
      }

      // DDB stores "a number of times equal to your Wisdom modifier (minimum of once)" as the bare
      // modifier, which gives no uses at a 0 or negative modifier; the floor only exists in the text
      if (statModifierUsesId && typeof maxUses === "string" && DDBDataUtils.MINIMUM_ONCE.test(description)) {
        maxUses = `max(1, ${maxUses})`;
      }

      const useProficiencyBonus = foundry.utils.getProperty(data, "useProficiencyBonus");
      if (useProficiencyBonus) {
        if (maxUses === 0) {
          maxUses = `@prof`;
        } else {
          const proficiencyBonusOperator = foundry.utils.getProperty(data, "proficiencyBonusOperator");
          switch (proficiencyBonusOperator) {
            case 2:
              maxUses = `${maxUses} * @prof`;
              break;
            case 1:
            default:
              maxUses = `${maxUses} + @prof`;
          }
        }
      }

      if (scaleValue) {
        maxUses = scaleValue;
      }

      const finalMaxUses = maxUses
        ? Number.isInteger(maxUses)
          ? maxUses as number
          : maxUses.toString().trim().replace(/^\+/, "").trim()
        : null;

      return {
        spent: foundry.utils.getProperty(data, "numberUsed") as number ?? null,
        max: (finalMaxUses != 0) ? `${finalMaxUses}` : null,
        recovery: DDBDataUtils.#recoveryForReset(resetType),
      };
    } else if (scaleValue) {
      const maxUses = scaleValue;

      return {
        spent: foundry.utils.getProperty(data, "numberUsed") as number ?? null,
        max: (maxUses !== "") ? maxUses : null,
        recovery: DDBDataUtils.#recoveryForReset(resetType),
      };
    } else if (foundry.utils.hasProperty(data, "value")) {
      return {
        spent: foundry.utils.getProperty(data, "numberUsed") as number ?? null,
        max: `${data.value}`,
        recovery: DDBDataUtils.#recoveryForReset(resetType),
      };
    }

    return null;
  }

}
