import { DICTIONARY } from "../../config/_module";
import { DDBEffectImporter, logger, utils, DDBCompendiumFolders, DDBItemImporter, DDBSources } from "../../lib/_module";
import DDBAction from "./DDBAction";
import DDBAttackAction from "./DDBAttackAction";
import DDBFeatureMixin from "./DDBFeatureMixin";
import DDBClassFeatures from "./DDBClassFeatures";
import {
  DDBGenericEnricher,
  DDBClassFeatureEnricher,
  DDBSpeciesTraitEnricher,
  DDBFeatEnricher,
  DDBBackgroundEnricher,
} from "../enrichers/_module";
import { DDBFeatureActivity } from "../activities/_module";
import DDBFeature from "./DDBFeature";
import DDBChoiceFeature from "./DDBChoiceFeature";
import { DDBDataUtils, SpeciesLineage, SystemHelpers } from "../lib/_module";
import AdvancementHelper from "../advancements/AdvancementHelper";
import AdvancementOrigin from "../advancements/AdvancementOrigin";
import DDBCharacter from "../DDBCharacter";
import type DDBSummonsManager from "../companions/DDBSummonsManager";

interface ISpellsGranted {
  feature: string;
  spells: string[];
  use2024Spells: boolean;
}

export default class CharacterFeatureFactory {

  // feature parsing hints

  static LEGACY_SKIPPED_FEATURES = DICTIONARY.parsing.features.LEGACY_SKIPPED_FEATURES;
  static SKIPPED_FEATURES_2014 = DICTIONARY.parsing.features.SKIPPED_FEATURES_2014;
  static TASHA_VERSATILE = DICTIONARY.parsing.features.TASHA_VERSATILE;
  static SKIPPED_FEATURES = DICTIONARY.parsing.features.SKIPPED_FEATURES;
  static SKIPPED_FEATURES_STARTS_WITH = DICTIONARY.parsing.features.SKIPPED_FEATURES_STARTS_WITH;
  static SKIPPED_FEATURES_ENDS_WITH = DICTIONARY.parsing.features.SKIPPED_FEATURES_ENDS_WITH;
  static SKIPPED_FEATURES_INCLUDES = DICTIONARY.parsing.features.SKIPPED_FEATURES_INCLUDES;
  static IGNORED_PARENT_CHOICE_FEATURES = DICTIONARY.parsing.features.IGNORED_PARENT_CHOICE_FEATURES;

  // if there are duplicate name entries in your feature use this, due to multiple features in builder
  // and sheet with different descriptions.
  static FORCE_DUPLICATE_FEATURE = DICTIONARY.parsing.features.FORCE_DUPLICATE_FEATURE;
  static FORCE_DUPLICATE_OVERWRITE = DICTIONARY.parsing.features.FORCE_DUPLICATE_OVERWRITE;

  // always duplicate these features
  static FORCE_FEATURE_CLASS_MATCH = DICTIONARY.parsing.features.FORCE_FEATURE_CLASS_MATCH;

  ddbCharacter: DDBCharacter;
  ddbData: IDDBData;
  excludedOriginFeatures: number[];
  // created at the start of the class-features processing before any read
  _ddbClassFeatures!: DDBClassFeatures;
  parsed: {
    actions: T5eFeatureMixinDataTypes[];
    features: T5eFeatureMixinDataTypes[];
  };
  processed: {
    actions: T5eFeatureMixinDataTypes[];
    features: T5eFeatureMixinDataTypes[];
  };
  data: {
    actions: T5eFeatureMixinDataTypes[];
    features: T5eFeatureMixinDataTypes[];
  };
  rawCharacter: I5ePCData;
  spellLinks: IDDBSpellLink[];
  spellsGranted: Record<string, ISpellsGranted[]>;
  pendingCompendiumDocuments: {
    features: T5eFeatureMixinDataTypes[];
    traits: T5eFeatureMixinDataTypes[];
    feats: T5eFeatureMixinDataTypes[];
    backgrounds: T5eFeatureMixinDataTypes[];
    classMeta: { name: string; version: string; subclassName: string | null; classId?: number | null }[];
    raceFolderSources: any[];
  };

  constructor(ddbCharacter: DDBCharacter) {
    if (!ddbCharacter.source) {
      throw new Error("CharacterFeatureFactory requires a DDBCharacter with loaded source data");
    }
    this.ddbCharacter = ddbCharacter;
    this.ddbData = ddbCharacter.source.ddb;
    this.rawCharacter = ddbCharacter.raw.character;

    this.parsed = {
      actions: [],
      features: [],
    };

    this.processed = {
      actions: [],
      features: [],
    };

    this.data = {
      actions: [],
      features: [],
    };

    this.spellLinks = [];

    this.spellsGranted = {};

    this.excludedOriginFeatures = this.ddbData.character.optionalOrigins
      .map((f) => f.affectedRacialTraitId)
      .filter((id): id is number => Boolean(id));

    this.pendingCompendiumDocuments = {
      features: [],
      traits: [],
      feats: [],
      backgrounds: [],
      classMeta: [],
      raceFolderSources: [],
    };
  }

  // DDB names the leveled repeats of a feature with a level prefix ("9: Critical Shot").
  // DDBFeatureMixin strips that prefix from the document name but leaves originalName
  // intact, so a FORCE_DUPLICATE_* entry keyed on the feature's real name never matches
  // the repeats it exists to suppress.
  static LEVEL_PREFIX_MATCH = /^\d+: (.*)$/;

  /** the name to test against the FORCE_DUPLICATE_* lists, level prefix removed */
  static duplicateCheckName(doc: T5eFeatureMixinDataTypes): string {
    const name = doc.flags?.ddbimporter?.originalName ?? doc.name;
    return CharacterFeatureFactory.LEVEL_PREFIX_MATCH.exec(name)?.[1].trim() ?? name;
  }

  // DDB ships some features twice, once for the builder and once for the sheet, and the sheet
  // copy carries crud the builder copy does not (a stripped note's leftover <hr>, &nbsp;,
  // different wrapping). Comparing rendered text rather than markup keeps those pairs matched,
  // otherwise the caller treats the second copy as a new level's text and appends it whole.
  static isDuplicateFeature(items: T5eFeatureMixinDataTypes[], item: T5eFeatureMixinDataTypes, { matchClass = false } = {}) {
    const forceFeatureClassMatch = matchClass || CharacterFeatureFactory.FORCE_FEATURE_CLASS_MATCH.includes(item.flags?.ddbimporter?.originalName ?? item.name);
    const itemDescription = utils.renderLesserString(item.system.description?.value ?? "");
    return items.some((dup: any) => {
      const classMatched = !forceFeatureClassMatch || (forceFeatureClassMatch
        && foundry.utils.hasProperty(dup.flags.ddbimporter, "class")
        && foundry.utils.hasProperty(item.flags.ddbimporter ?? {}, "class")
        && dup.flags.ddbimporter.class === item.flags.ddbimporter?.class);

      return dup.name === item.name
        && utils.renderLesserString(dup.system.description?.value ?? "") === itemDescription
        && classMatched;
    });
  }

  static getNameMatchedFeature(items: T5eFeatureMixinDataTypes[], item: T5eFeatureMixinDataTypes, { matchClass = false } = {}) {
    const forceFeatureClassMatch = matchClass || CharacterFeatureFactory.FORCE_FEATURE_CLASS_MATCH.includes(item.flags?.ddbimporter?.originalName ?? item.name);
    return items.find((dup: any) => {
      const classMatched = !forceFeatureClassMatch || (forceFeatureClassMatch
        && foundry.utils.hasProperty(dup.flags.ddbimporter, "class")
        && foundry.utils.hasProperty(item.flags.ddbimporter ?? {}, "class")
        && dup.flags.ddbimporter.class === item.flags.ddbimporter?.class);

      return dup.name === item.name
        && item.flags.ddbimporter?.type === dup.flags.ddbimporter.type
        && classMatched;
    });
  }

  static includedFeatureNameCheck(featName: string) {
    const includeTashaVersatile = utils.getSetting<boolean>("character-update-policy-include-versatile-features");

    const nameAllowed =
      !CharacterFeatureFactory.LEGACY_SKIPPED_FEATURES.includes(featName)
      && !CharacterFeatureFactory.SKIPPED_FEATURES.includes(featName)
      && !CharacterFeatureFactory.SKIPPED_FEATURES_STARTS_WITH.some((text) => featName.startsWith(text))
      && !CharacterFeatureFactory.SKIPPED_FEATURES_ENDS_WITH.some((text) => featName.endsWith(text))
      && !CharacterFeatureFactory.SKIPPED_FEATURES_INCLUDES.some((text) => featName.includes(text))
      && !featName.match(/(?:\w+) Weapon Master(?:y|ies)(?:$|:)/igm)
      && !featName.match(/(?:\d+:) Weapon Master(?:y|ies)(?:$|:)/igm)
      && (includeTashaVersatile || (!includeTashaVersatile && !CharacterFeatureFactory.TASHA_VERSATILE.includes(featName)));

    logger.debug(`Checking ${featName}, status: ${nameAllowed}`);

    return nameAllowed;
  }

  _getCustomActions(displayedAsAttack: boolean): IDDBCustomAction[] {
    const customActions = this.ddbData.character.customActions
      .filter((action) => action.displayAsAttack === displayedAsAttack)
      .map((action) => {
        action.dice = {
          diceString: action.diceCount && action.diceType ? `${action.diceCount}d${action.diceType}` : null,
          fixedValue: action.fixedValue,
        };

        const range: IDDBCustomActionRange = {
          aoeType: action.aoeType,
          aoeSize: action.aoeSize,
          range: action.range as number,
          long: action.longRange,
        };
        action.range = range;

        if (action.statId) action.abilityModifierStatId = action.statId;

        action.activation = {
          activationTime: action.activationTime,
          activationType: action.activationType,
        };

        action.isCustomAction = true;

        return action;
      });

    return customActions;
  }

  async getUnarmedStrike(overrides: Partial<IDDBConfigNaturalAction> = {}) {
    const unarmedStrikeMock = CONFIG.DDB.naturalActions[0];
    unarmedStrikeMock.displayAsAttack = true;
    const strikeMock = Object.assign(unarmedStrikeMock, overrides);
    const primaryClass = this.ddbData.character.classes.find((c) => c.isStartingClass);
    if (!primaryClass) {
      logger.debug("getUnarmedStrike: no starting class on character, skipping action generation");
      return null;
    }
    const firstSource = primaryClass.definition.sources?.[0];
    // no source data on the class, treat as 2024 (matches the custom content convention)
    const is2014 = DDBSources.homebrewIs2014(primaryClass.definition)
      ?? (firstSource ? DDBSources.is2014Source(firstSource) : false);
    const sources: IDDBSource[] = is2014
      ? [
        {
          "sourceId": 1,
          "pageNumber": null,
          "sourceType": 2,
        },
      ]
      : [
        {
          "sourceId": 148,
          "pageNumber": null,
          "sourceType": 2,
        },
      ];
    foundry.utils.setProperty(strikeMock, "sources", sources);

    const enricherClass = CharacterFeatureFactory.DDB_TYPE_ENRICHERS["other"];
    const enricher = new enricherClass({
      activityGenerator: DDBFeatureActivity,
    });
    await enricher.init();
    const feature = await this.getFeatureFromAction({
      action: strikeMock,
      enricher,
      isAttack: true,
    });

    return feature;

  }

  async _generateUnarmedStrikeAction(overrides: Partial<IDDBConfigNaturalAction> = {}) {
    const action = await this.getUnarmedStrike(overrides);
    if (action) {
      this.parsed.actions.push(action);
    }
  }

  static DDB_TYPE_ENRICHERS: Record<string, new (...args: any[]) => TDDBEnricher> = {
    "class": DDBClassFeatureEnricher,
    "race": DDBSpeciesTraitEnricher,
    "feat": DDBFeatEnricher,
    "other": DDBGenericEnricher,
    "background": DDBBackgroundEnricher,
  };

  async _generateAttackActions() {
    const attackActionsBase = [
      // do class options here have a class id, needed for optional class features
      this.ddbData.character.actions.class
        .filter((action) => DDBDataUtils.findClassByFeatureId(this.ddbData, action.componentId))
        .map((t) => {
          t.actionSource = "class";
          return t;
        }),
      this.ddbData.character.actions.race.map((t) => {
        t.actionSource = "race";
        return t;
      }),
      this.ddbData.character.actions.feat.map((t) => {
        t.actionSource = "feat";
        return t;
      }),
      this._getCustomActions(true),
    ]
      .flat()
      .filter((action) => action.name && action.name !== ""
        && (action.isCustomAction
        || DDBAction.KEEP_ACTIONS.some((a) => utils.nameString(action.name) === a)
        || DDBAction.KEEP_ACTIONS_2024.some((a) => utils.nameString(action.name) === a
          && !this.isAction2014(action)
          && action.activation?.activationType !== 3, // hardcoded to avoid bonus actions here
        )
        || DDBAction.KEEP_ACTIONS_STARTSWITH.some((a) => utils.nameString(action.name).startsWith(a))),
      )
      .filter((action) => DDBDataUtils.displayAsAttack(this.ddbData, action, this.rawCharacter));

    const attackActions = (await Promise.all(attackActionsBase
      .map(async (action) => {
        const enricherType = "actionSource" in action && action.actionSource ? action.actionSource : "other";
        const enricherClass = CharacterFeatureFactory.DDB_TYPE_ENRICHERS[enricherType];
        const enricher = new enricherClass({
          activityGenerator: DDBFeatureActivity,
        });
        await enricher.init();
        const featureType = "actionSource" in action && action.actionSource ? action.actionSource : "class";
        const feature = await this.getFeatureFromAction({
          action,
          type: featureType,
          enricher,
          isAttack: true,
        });
        return feature;
      })))
      .filter((a) => !foundry.utils.hasProperty(a, "flags.ddbimporter.skip"));

    logger.debug("attack actions", attackActions);
    this.parsed.actions = this.parsed.actions.concat(attackActions);
  }

  actionParsed(action: TDDBActionTypes) {
    // const attacksAsFeatures = game.settings.get("ddb-importer", "character-update-policy-use-actions-as-features");
    // originalName holds the raw DDB name, the document name may be a DDB custom name
    const rawName = utils.nameString(action.name);
    const customName = DDBDataUtils.getName(this.ddbData, action, this.rawCharacter);
    const exists = this.parsed.actions.some((attack) => {
      const originalName = (foundry.utils.getProperty(attack, "flags.ddbimporter.originalName") as string) ?? attack.name;
      return originalName === rawName || attack.name === customName;
    });
    return exists;
    // return attacksAsFeatures && exists;
  }

  _highestLevelActionFeature(action: IDDBAction, type: ICoreSourceTypes): IDDBClassFeature | null {
    const feature: IDDBClassFeature = this.ddbData.character.actions[type]
      .filter((a) => a.name === action.name)
      .reduce((prev: IDDBClassFeature, cur: IDDBAction) => {
        const klass = DDBDataUtils.findClassByFeatureId(this.ddbData, cur.componentId);
        if (!klass) return prev;
        const feature = klass.classFeatures.find((f) => f.definition.id === cur.componentId);
        if (!feature) return prev;
        if (feature.definition.requiredLevel > klass.level) return prev;
        return prev.definition.requiredLevel > feature.definition.requiredLevel ? prev : feature;
      }, { componentId: null, definition: { requiredLevel: 0 } } as unknown as IDDBClassFeature);

    return feature;
  }

  isAction2014(action: TDDBActionTypes) {
    // treat custom actions as 2024, since they are not in the DDB data and we don't have a source to check against
    if (!("componentId" in action) || !action.componentId) return false;
    const klass = DDBDataUtils.findClassByFeatureId(this.ddbData, action.componentId);
    // no matching class (e.g. race/feat actions) or no source data: treat as 2024
    return DDBSources.homebrewIs2014(klass?.definition)
      ?? klass?.definition.sources?.every((s) => DDBSources.is2014Source(s)) ?? false;
  }

  async _generateOtherActions() {
    // do class options here have a class id, needed for optional class features
    const classActions = this.ddbData.character.actions.class.filter((action) =>
      DDBDataUtils.findClassByFeatureId(this.ddbData, action.componentId)
      && (!DDBAction.HIGHEST_LEVEL_ONLY_ACTION_MATCH.includes(utils.nameString(action.name))
        || (DDBAction.HIGHEST_LEVEL_ONLY_ACTION_MATCH.includes(utils.nameString(action.name))
        && this._highestLevelActionFeature(action, "class")?.definition?.id === action.componentId)),
    ).map((t) => {
      t.actionSource = "class";
      return t;
    });

    const actionsToBuild: TDDBActionTypes[] = [
      classActions,
      this.ddbData.character.actions.race.map((t) => {
        t.actionSource = "race";
        return t;
      }),
      this.ddbData.character.actions.feat.map((t) => {
        t.actionSource = "feat";
        return t;
      }),
      this._getCustomActions(false),
    ]
      .flat()
      .filter((action) => action.name && action.name !== ""
        && (action.isCustomAction
        || DDBAction.KEEP_ACTIONS.some((a) => utils.nameString(action.name) === a)
        || DDBAction.KEEP_ACTIONS_2024.some((a) => utils.nameString(action.name) === a
          && !this.isAction2014(action)
          && action.activation?.activationType !== 3, // hardcoded to avoid bonus actions here
        )
        || DDBAction.KEEP_ACTIONS_STARTSWITH.some((a) => utils.nameString(action.name).startsWith(a))),
      )
      .filter((action) => {
        // const displayAsAttack = DDBDataUtils.displayAsAttack(this.ddbData, action, this.rawCharacter);
        // lets grab other actions and add, make sure we don't get attack based ones that haven't parsed
        const isParsed = this.actionParsed(action);
        // console.warn("isParsed", { action, ddbname: name, isParsed });
        return !isParsed;
      });

    // console.warn("otherActions", {
    //   classActions,
    //   parsedActions: deepClone(this.parsed.actions),
    //   actionsToBuild,
    // });

    const otherActions = (await Promise.all(actionsToBuild
      .map(async(action) => {
        logger.debug(`Getting Other Action ${action.name}`);

        const enricherType = "actionSource" in action && action.actionSource ? action.actionSource : "other";
        const enricherClass = CharacterFeatureFactory.DDB_TYPE_ENRICHERS[enricherType];
        const enricher = new enricherClass({
          activityGenerator: DDBFeatureActivity,
        });
        await enricher.init();

        const featureType = "actionSource" in action && action.actionSource ? action.actionSource : "class";
        const feature = await this.getFeatureFromAction({
          action,
          type: featureType,
          enricher,
          isAttack: false,
        });
        return feature;
      })))
      .filter((a) => !foundry.utils.hasProperty(a, "flags.ddbimporter.skip"));

    logger.debug("other actions", otherActions);
    this.parsed.actions = this.parsed.actions.concat(otherActions);
  }

  async processActions() {
    await this._generateAttackActions();
    await this._generateUnarmedStrikeAction();
    await this._generateOtherActions();

    this.processed.actions = foundry.utils.duplicate(this.parsed.actions) as unknown as T5eFeatureMixinDataTypes[];

    this.processed.actions.sort().sort((a, b) => {
      if (!("activities" in a.system) || !("activities" in b.system)) return 0;
      if (!Object.values(a.system.activities).some((a) => foundry.utils.hasProperty(a, "activation.type"))) {
        return 1;
      } else if (!Object.values(b.system.activities).some((b) => foundry.utils.hasProperty(b, "activation.type"))) {
        return -1;
      } else {
        // guaranteed by the some() checks above
        const aActivity = Object.values(a.system.activities)
          .find((act) => foundry.utils.hasProperty(act, "activation.type"));
        const bActivity = Object.values(b.system.activities)
          .find((act) => foundry.utils.hasProperty(act, "activation.type"));
        if (!aActivity || !bActivity) return 0;
        const aActionTypeID = DICTIONARY.actions.activationTypes.find(
          (type) => type.value === aActivity.activation.type,
        )?.id;
        const bActionTypeID = DICTIONARY.actions.activationTypes.find(
          (type) => type.value === bActivity.activation.type,
        )?.id;
        if (aActionTypeID === undefined || bActionTypeID === undefined) return 0;
        if (aActionTypeID > bActionTypeID) {
          return 1;
        } else if (aActionTypeID < bActionTypeID) {
          return -1;
        } else {
          return 0;
        }
      }
    });

    for (const action of this.processed.actions) {
      await DDBFeatureMixin.finalFixes(action);
    }

    this.updateIds("actions");
  }

  updateIds(type: keyof CharacterFeatureFactory["processed"]) {
    this.ddbCharacter.updateItemIds(this.processed[type]);
  }

  #itemGrantLink(feature: T5eFeatureMixinDataTypes, id:string) {
    // "added": {
    //   "TlT20Gh1RofymIDY": "Compendium.dnd5e.classfeatures.Item.u4NLajXETJhJU31v",
    //   "2PZlmOVkOn2TbR1O": "Compendium.dnd5e.classfeatures.Item.hpLNiGq7y67d2EHA"
    // }
    const linkingData = foundry.utils.getProperty(feature, "flags.ddbimporter.advancementLink") as IDDBFeaturesAdvancementLinkData[] | undefined;
    const advancements = feature.system.advancement;
    const advancement = advancements?.[id];
    const dataLink = linkingData?.find((d) => d._id === advancement?._id);

    if (!dataLink || !linkingData || !advancement || !advancements) {
      logger.warn(`Advancement for ${feature.name} (id ${id}) missing required data for linking`, {
        advancement,
        linkingData,
        dataLink,
      });
      return;
    }

    const added: Record<string, string> = {};
    for (const [advancementFeatureName, uuid] of Object.entries(dataLink.features)) {
      logger.debug(`Advancement ${advancement._id} searching for Feature ${advancementFeatureName} (${uuid})`, {
        advancement,
        advancementFeatureName,
        uuid,
      });

      const characterFeature = this.ddbCharacter.getDataFeature(advancementFeatureName);
      if (characterFeature) {
        logger.debug(`Advancement ${advancement._id} found Feature ${advancementFeatureName} (${uuid})`);
        added[characterFeature._id] = uuid;
        foundry.utils.setProperty(characterFeature, "flags.dnd5e.sourceId", uuid);
        AdvancementOrigin.link(characterFeature, feature, advancement._id);
      }
    }

    if (Object.keys(added).length > 0) {
      advancement.value = {
        added,
      };
      advancements[id] = advancement;
    }
  }

  #itemChoiceLink(feature: T5eFeatureMixinDataTypes, id:string) {
    const linkingData = foundry.utils.getProperty(feature, "flags.ddbimporter.advancementLink") as IDDBFeaturesAdvancementLinkData[] | undefined;
    const advancements = feature.system.advancement;
    const advancement = advancements?.[id];
    const dataLink = linkingData?.find((d) => d._id === advancement?._id);

    if (!dataLink || !linkingData || !advancement || !advancements) {
      logger.warn(`Advancement for ${feature.name} (id ${id}) missing required data for linking`, {
        advancement,
        linkingData,
        dataLink,
      });
      return;
    }

    const added: Record<string, string> = {};
    for (const [advancementFeatureName, uuid] of Object.entries(dataLink.features)) {
      const characterFeature = this.ddbCharacter.getDataFeature(advancementFeatureName);
      if (characterFeature) {
        logger.debug(`Advancement ${advancement._id} found Feature ${advancementFeatureName} (${uuid})`);
        added[characterFeature._id] = uuid;
        foundry.utils.setProperty(characterFeature, "flags.dnd5e.sourceId", uuid);
        AdvancementOrigin.link(characterFeature, feature, advancement._id);
      }
    }

    // ItemChoice stores selections keyed by choice level (backgrounds grant at level 0),
    // unlike ItemGrant's flat `value.added`.
    if (Object.keys(added).length > 0) {
      advancement.value = {
        added: {
          "0": added,
        },
      };
      advancements[id] = advancement;
    }
  }

  #addGenericAdvancementOrigins(types: (keyof CharacterFeatureFactory["processed"])[] = ["actions", "features"]) {
    for (const type of types) {
      for (const feature of this.ddbCharacter.data[type]) {

        if (foundry.utils.hasProperty(feature, "flags.dnd5e.advancementOrigin")) continue;
        const typeFlag = foundry.utils.getProperty(feature, "flags.ddbimporter.type")
          ?? foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.type");
        const classFlag = foundry.utils.getProperty(feature, "flags.ddbimporter.class")
          ?? foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.class");

        if (typeFlag == "race" && foundry.utils.hasProperty(this.ddbCharacter, "data.race._id")) {
          AdvancementOrigin.link(feature, this.ddbCharacter.data.race);
        } else if (typeFlag === "background") {
          const background = this.ddbCharacter.data.features.find((b) => b.type === "background");
          if (background) {
            AdvancementOrigin.link(feature, background);
          }
        } else if (typeFlag === "class" && classFlag) {
          const klass = this.ddbCharacter.data.classes.find(
            (k) => k.name === classFlag,
          );
          if (klass) {
            AdvancementOrigin.link(feature, klass);
          }
        }
      }
    }
  }

  linkFeatures(types: (keyof CharacterFeatureFactory["processed"])[] = ["actions", "features"]) {
    logger.debug("Linking Feature Factory Advancements to Features", {
      CharacterFeatureFactory: this,
      types,
    });
    // a feature's own origin comes first: what its advancements grant inherits the feature's root
    this.#addGenericAdvancementOrigins(types);
    for (const type of types) {
      for (const feature of this.ddbCharacter.data[type] as (T5eFeatureMixinDataTypes)[]) {
        if (!("advancement" in feature.system)) continue;
        const linkingData = foundry.utils.getProperty(feature, "flags.ddbimporter.advancementLink") as IDDBFeaturesAdvancementLinkData[];
        if (linkingData) {
          logger.debug("Linking Advancements to Features", {
            feature,
            linkingData,
          });
          for (const [id, a] of Object.entries(feature.system.advancement ?? {})) {
            const dataLink = linkingData.find((d) => d._id === a._id);

            if (a.type === "ItemGrant" && dataLink) {
              this.#itemGrantLink(feature, id);
            } else if (a.type === "ItemChoice" && dataLink) {
              this.#itemChoiceLink(feature, id);
            }
          }
        }
      }
    }
  }

  /**
   * Links the spells DDB grants through a feat (`spells.feat`) or a class feature (spells looked
   * up as `classFeature`: subclass spell lists, Words of Creation, Magical Discoveries, the
   * Fighting Style cantrips) to that document's spell advancements, as DDBRace.linkSpells does for
   * species: every ItemGrant and ItemChoice built for a spell records the matching spell items in
   * `value.added`, and each spell is stamped with the advancement origin so dnd5e treats it as
   * granted by the feature.
   *
   * Grants and pooled choices match by the names the advancement was built from, or by the
   * compendium spell the item was parsed from. A list choice (Magic Initiate's cantrips, Fey
   * Touched's level 1 spell) has no pool, so it takes the feat's still unlinked spells of the
   * restricted level, up to the choice count. Slot-using copies made for "add to your spell list"
   * feats belong to the class list, so they are never linked.
   */
  linkSpells(types: (keyof CharacterFeatureFactory["processed"])[] = ["actions", "features"]) {
    // the DDB spell lookup that pairs with each feature type
    // species traits carry their spells on the species, except the picked lineage of a lineage choice
    // trait (SpeciesLineage), whose document grants them
    const lookups: Record<string, string> = { feat: "feat", class: "classFeature", race: "race" };
    const spellsByLookup = new Map<string, I5eSpellItem[]>();
    for (const lookup of Object.values(lookups)) {
      spellsByLookup.set(lookup, this.ddbCharacter.data.spells.filter((spell) => {
        const dndbeyond = spell.flags.ddbimporter?.dndbeyond;
        return dndbeyond?.lookup === lookup && dndbeyond.granted !== true;
      }));
    }
    logger.debug("Linking feature spell advancements", { spellsByLookup, spellLinks: this.spellLinks });

    for (const type of types) {
      for (const feature of this.ddbCharacter.data[type] as T5eFeatureMixinDataTypes[]) {
        const featureType = foundry.utils.getProperty(feature, "flags.ddbimporter.type") as string;
        if (featureType === "race" && !SpeciesLineage.isOptionDocument(feature)) continue;
        const lookup = lookups[featureType];
        const spells = lookup ? spellsByLookup.get(lookup) : undefined;
        if (!spells || spells.length === 0) continue;
        if (!("advancement" in feature.system) || !feature.system.advancement) continue;
        this.#linkFeatSpells(feature, spells);
      }
    }
  }

  /** The feat's own spells, free casts first so a slot-using duplicate is only linked when nothing else matches. */
  #featSpellCandidates(feature: T5eFeatureMixinDataTypes, featSpells: I5eSpellItem[]): I5eSpellItem[] {
    const featId = foundry.utils.getProperty(feature, "flags.ddbimporter.id") as number | undefined;
    // DDB looks up a chosen option's spells (Primal Order: Magician, Eldritch Invocations: Pact of
    // the Chain) under the option's id and label, while the feature keeps its parent's id and the
    // "Parent: Option" name
    const optionId = foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.choice.optionId") as number | undefined;
    const optionLabel = foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.choice.label") as string | undefined;
    // a renamed option ("Fighting Style: Druidic Warrior" shown as "Druidic Warrior") answers to both names
    // a picked lineage's spells are recorded under DDB's "... Spells" companion of its trait
    const lineageSpellsName = SpeciesLineage.isOptionDocument(feature)
      ? SpeciesLineage.spellsTraitName(foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.choice.parentName") as string)
      : undefined;
    const featNames = [
      foundry.utils.getProperty(feature, "flags.ddbimporter.originalName") as string | undefined,
      feature.name,
      optionLabel,
      lineageSpellsName,
    ].filter((name): name is string => Boolean(name)).map((name) => utils.nameString(name));
    return featSpells
      .filter((spell) => {
        if (!spell._id || foundry.utils.hasProperty(spell, "flags.dnd5e.advancementOrigin")) return false;
        const dndbeyond = spell.flags.ddbimporter?.dndbeyond;
        if (featId !== undefined && dndbeyond?.lookupId === featId) return true;
        if (optionId !== undefined && optionId !== null && dndbeyond?.lookupId === optionId) return true;
        return dndbeyond?.lookupName !== undefined && featNames.includes(utils.nameString(dndbeyond.lookupName));
      })
      .sort((a, b) => Number(a.flags.ddbimporter?.dndbeyond.usesSpellSlot ?? false) - Number(b.flags.ddbimporter?.dndbeyond.usesSpellSlot ?? false));
  }

  /** The lowest level an ItemChoice offers picks at, "0" when it names none. */
  static firstChoiceLevel(advancement: I5eAdvancementItemChoice): string {
    const levels = Object.entries(advancement.configuration?.choices ?? {})
      .filter(([, choice]) => typeof choice?.count === "number" && choice.count > 0)
      .map(([level]) => Number(level))
      .filter((level) => Number.isFinite(level));
    return levels.length > 0 ? String(Math.min(...levels)) : "0";
  }

  #linkFeatSpells(feature: T5eFeatureMixinDataTypes, featSpells: I5eSpellItem[]) {
    if (!("advancement" in feature.system) || !feature.system.advancement) return;
    const advancementRecord = feature.system.advancement;
    const candidates = this.#featSpellCandidates(feature, featSpells);
    if (candidates.length === 0) return;

    const spellName = (spell: I5eSpellItem) => utils.nameString(spell.flags.ddbimporter?.originalName ?? spell.name).toLowerCase();
    const compendiumSource = (spell: I5eSpellItem) => foundry.utils.getProperty(spell, "_stats.compendiumSource") as string | undefined;
    const claim = (spell: I5eSpellItem, uuid: string, advancementId: string) => {
      candidates.splice(candidates.indexOf(spell), 1);
      foundry.utils.setProperty(spell, "flags.dnd5e.sourceId", uuid);
      AdvancementOrigin.link(spell, feature, advancementId);
      logger.debug(`Advancement Feat ${feature.name} (${advancementId}) linked spell ${spell.name} (${uuid})`);
    };
    // a named entry matches the spell it was built from, a bare uuid the compendium spell the item came from
    const matchEntry = (entry: { uuid: string; name?: string }) => candidates.find((spell) =>
      (entry.name !== undefined && utils.nameString(entry.name).toLowerCase() === spellName(spell))
      || compendiumSource(spell) === entry.uuid,
    );

    // grants claim their named spells before a list choice takes what is left at its level
    const advancements = Object.entries(advancementRecord)
      .filter(([, a]) => ["ItemGrant", "ItemChoice"].includes(a.type ?? ""))
      .sort(([, a], [, b]) => Number(a.type === "ItemChoice") - Number(b.type === "ItemChoice"));

    for (const [id, advancement] of advancements) {
      const configuration = (advancement as I5eAdvancementItemGrant | I5eAdvancementItemChoice).configuration;
      if (!configuration?.spell && configuration?.type !== "spell") continue;
      if (candidates.length === 0) break;
      const advancementId = advancement._id ?? id;
      const spellLink = this.spellLinks.find((l) => l.advancementId === advancementId);
      const added: Record<string, string> = {};
      let ability: string | undefined;

      if (advancement.type === "ItemGrant") {
        const items = (advancement as I5eAdvancementItemGrant).configuration.items ?? [];
        const entries = spellLink?.uuids?.length ? spellLink.uuids : items;
        for (const entry of entries) {
          const spell = matchEntry(entry);
          if (!spell?._id) continue;
          ability = spell.flags.ddbimporter?.dndbeyond.ability ?? ability;
          added[spell._id] = entry.uuid;
          claim(spell, entry.uuid, advancementId);
        }
      } else {
        const choiceConfiguration = (advancement as I5eAdvancementItemChoice).configuration;
        const pool = spellLink?.uuids?.length ? spellLink.uuids : (choiceConfiguration.pool ?? []);
        const counts = Object.values(choiceConfiguration.choices ?? {})
          .map((c) => c.count)
          .filter((c): c is number => typeof c === "number");
        let remaining = counts.length > 0 ? counts.reduce((total, c) => total + c, 0) : Infinity;
        const restrictedLevel = choiceConfiguration.restriction?.level;
        // "available" (any level the caster can cast) restricts nothing here
        const level = restrictedLevel === undefined || restrictedLevel === null || restrictedLevel === ""
          || Number.isNaN(Number(restrictedLevel))
          ? undefined
          : Number(restrictedLevel);

        const picks: { spell: I5eSpellItem; uuid: string }[] = [];
        if (pool.length > 0) {
          for (const entry of pool) {
            const spell = matchEntry(entry);
            if (spell && !picks.some((p) => p.spell === spell)) picks.push({ spell, uuid: entry.uuid });
          }
        } else {
          for (const spell of candidates) {
            const uuid = compendiumSource(spell);
            if (!uuid) continue;
            if (level !== undefined && spell.system.level !== level) continue;
            picks.push({ spell, uuid });
          }
        }
        for (const { spell, uuid } of picks) {
          if (remaining <= 0 || !spell._id) break;
          remaining -= 1;
          ability = spell.flags.ddbimporter?.dndbeyond.ability ?? ability;
          added[spell._id] = uuid;
          claim(spell, uuid, advancementId);
        }
      }

      if (Object.keys(added).length === 0) continue;
      const existingValue = (advancement.value ?? {}) as Record<string, unknown>;
      const value: Record<string, unknown> = { ...existingValue };
      if (ability !== undefined) value.ability = ability;
      if (advancement.type === "ItemGrant") {
        value.added = { ...((existingValue.added as Record<string, string> | undefined) ?? {}), ...added };
      } else {
        // ItemChoice stores selections keyed by the level the choice was made at: the first level
        // offering picks (a feat's 0, Magical Discoveries' 6)
        const existingAdded = (existingValue.added as Record<string, Record<string, string>> | undefined) ?? {};
        const choiceLevel = CharacterFeatureFactory.firstChoiceLevel(advancement as I5eAdvancementItemChoice);
        value.added = { ...existingAdded, [choiceLevel]: { ...(existingAdded[choiceLevel] ?? {}), ...added } };
      }
      advancement.value = value as typeof advancement.value;
      advancementRecord[id] = advancement;
    }
  }

  async getFeaturesFromDefinition(
    featDefinition: IDDBRacialTrait | IDDBFeat | IDDBGeneratedBackground | IDDBClassFeatureDefinition,
    type: ICoreSourceTypes,
    flags = {},
  ) {
    const rawDefinition = "definition" in featDefinition ? featDefinition.definition : featDefinition;
    // generated background definitions use `sources: IDDBSource[] | null` rather than the
    // optional sources of the other definition shapes; normalise null to undefined for parseSource
    const source = DDBSources.parseSource({
      ...rawDefinition,
      sources: rawDefinition.sources ?? undefined,
    });
    const ddbFeature = new DDBFeature({
      ddbCharacter: this.ddbCharacter,
      ddbData: this.ddbData,
      ddbDefinition: featDefinition,
      rawCharacter: this.rawCharacter,
      type,
      source,
      extraFlags: flags,
      fallbackEnricher: "Generic",
    });
    logger.debug(`Start CharacterFeatureFactory.getFeaturesFromDefinition (type: ${type}): ${ddbFeature.ddbDefinition.name}`);
    await ddbFeature.loadEnricher();
    logger.debug(`Loaded Enricher for ${ddbFeature.ddbDefinition.name}`);
    await ddbFeature.build();
    logger.debug(`CharacterFeatureFactory.getFeaturesFromDefinition (type: ${type}): ${ddbFeature.ddbDefinition.name}`, {
      ddbFeature,
      featDefinition,
      this: this,
      type,
    });
    // backgrounds and feats carry their own advancements; class and species features get theirs
    // from the class and species builders
    if (type === "background") {
      ddbFeature.generateBackgroundAbilityScoreAdvancement();
      // console.warn("Generating background advancements", ddbFeature);
      await ddbFeature.generateAdvancements();
      await ddbFeature.buildBackgroundFeatAdvancements();
      await ddbFeature._generateBackgroundEquipment();
    } else if (type === "feat") {
      ddbFeature.generateFeatAbilityScoreAdvancement();
      ddbFeature.generateFeatTraitAdvancements();
    }
    const choiceFeatures = ddbFeature.isChoiceFeature
      ? await DDBChoiceFeature.buildChoiceFeatures(ddbFeature)
      : [];

    const results = [];
    if (!CharacterFeatureFactory.IGNORED_PARENT_CHOICE_FEATURES.includes(ddbFeature.ddbDefinition.name)) {
      results.push(ddbFeature.data);
    }
    results.push(...choiceFeatures);

    return results;
  }


  async _buildRacialTraits(type: keyof CharacterFeatureFactory["parsed"] = "features") {
    logger.debug("Parsing racial traits");
    const traits = this.ddbData.character.race.racialTraits
      .filter(
        (trait) => CharacterFeatureFactory.includedFeatureNameCheck(trait.definition.name)
          && !trait.definition.hideInSheet
          && !this.excludedOriginFeatures.includes(trait.definition.id)
          && (this.ddbCharacter.totalLevels
            >= (trait.definition.requiredLevel ?? DICTIONARY.parsing.traitRequiredLevels[trait.definition.name] ?? 1)),
      );

    for (const trait of traits) {
      const features = await this.getFeaturesFromDefinition(trait, "race", {
        species: {
          fullRaceName: this.ddbCharacter._ddbRace.fullName,
          baseName: this.ddbCharacter._ddbRace.baseName,
          baseRaceName: this.ddbCharacter._ddbRace.baseRaceName,
          groupName: this.ddbCharacter._ddbRace.traitGroupName(trait.definition.name),
          isLineage: this.ddbCharacter._ddbRace.isLineage,
        },
      });
      features.forEach((item) => {
        const existingFeature = CharacterFeatureFactory.getNameMatchedFeature(this.parsed[type], item);
        const duplicateFeature = CharacterFeatureFactory.isDuplicateFeature(this.parsed[type], item)
          // ||
          || CharacterFeatureFactory.FORCE_DUPLICATE_FEATURE.includes(CharacterFeatureFactory.duplicateCheckName(item));
        logger.debug(`Processing racial trait ${item.name}`, {
          trait,
          existingFeature,
          duplicateFeature,
          item,
        });
        if (existingFeature && !duplicateFeature) {
          if (existingFeature.system.description) {
            existingFeature.system.description.value += `<h3>Racial Trait Addition</h3>${item.system.description?.value ?? ""}`;
          }
        } else if (existingFeature) {
          logger.debug(`Duplicate feature found for ${item.name}, skipping`, {
            existingFeature,
            trait,
          });
        } else if (!existingFeature) {
          foundry.utils.setProperty(item, "flags.ddbimporter.baseName", ((foundry.utils.getProperty(trait.definition, "fullName") as string) ?? trait.definition.name));
          foundry.utils.setProperty(item, "flags.ddbimporter.fullRaceName", this.ddbCharacter._ddbRace.fullName);
          // compendium trait matching keeps the lineage choice species (SpeciesLineage) apart from the rest
          foundry.utils.setProperty(item, "flags.ddbimporter.baseRaceName", this.ddbCharacter._ddbRace.baseRaceName);
          // compendium trait documents match on id and groupName: a subrace's own copies differ here
          foundry.utils.setProperty(item, "flags.ddbimporter.groupName", this.ddbCharacter._ddbRace.traitGroupName(trait.definition.name));
          foundry.utils.setProperty(item, "flags.ddbimporter.isLineage", this.ddbCharacter._ddbRace.isLineage);
          this.parsed[type].push(item);
        }
      });
    };
  }

  async _addFeats(type: keyof CharacterFeatureFactory["parsed"] = "features") {
    // add feats
    logger.debug("Parsing feats");
    const validFeats = this.ddbData.character.feats.filter((feat) =>
      CharacterFeatureFactory.includedFeatureNameCheck(feat.definition.name)
      // a background's ability score pseudo-feat becomes the background's ASI advancement; most are
      // named "X Ability Score Increase", but not all ("Cthulhu by Torchlight Ability Improvements")
      && !(feat.definition.categories ?? []).some((c) => c.tagName === "__INITIAL_ASI"),
    ).filter((feat) => {
      if (feat.componentId === null) return true;
      const isComponentId = DDBDataUtils.findComponentByComponentId(this.ddbData, feat.componentId);
      if (isComponentId) return true;
      if (this.ddbData.character.background.definition?.grantedFeats?.find((f) => f.id === feat.componentId)) {
        return true;
      }

      for (const [key, choices] of Object.entries(this.ddbData.character.choices)) {
        if (!choices) continue;
        if (!["feat", "background", "class", "item", "race"].includes(key)) continue;
        const match = choices.some((choice: IDDBChoiceEntry) =>
          choice.componentId === feat.componentId
          && choice.componentTypeId === feat.componentTypeId
          && choice.optionValue === feat.definition.id,
        );
        if (match) return true;
      }

      if (feat.definition.categories.some((c) => ["__DISPLAY_WITH_DATA_ORIGIN", "__DISGUISE_FEAT"].includes(c.tagName))) {
        const classOptions = this.getValidOptionalClassFeatures({ requireLevel: true });
        const grantedFeat = classOptions.some((co) => co.grantedFeats.some((gf: any) => gf.featIds.some((id: any) => id === feat.definition.id)));
        return grantedFeat;
      }

      return true;
    });
    logger.debug(`Valid feats`, {
      validFeats,
    });
    for (const feat of validFeats) {
      const feats = await this.getFeaturesFromDefinition(feat, "feat");
      this.parsed[type].push(...feats);
    };
  }

  async _addBackground(type: keyof CharacterFeatureFactory["parsed"] = "features") {
    logger.debug("Parsing background");
    const backgroundFeature = this.ddbCharacter.getBackgroundData();
    const backgroundFeats = await this.getFeaturesFromDefinition(backgroundFeature, "background");
    this.parsed[type].push(...backgroundFeats);
  }

  getValidOptionalClassFeatures({ requireLevel = true } = {}) {
    return this.ddbData.classOptions
      .filter((feat) => {
        if (!requireLevel || !foundry.utils.hasProperty(feat, "requiredLevel")) return true;
        const requiredLevel = foundry.utils.getProperty(feat, "requiredLevel") as number;
        const featClassId = foundry.utils.getProperty(feat, "classId") as number;
        const klass = this.ddbData.character.classes.find((cls) => cls.definition.id === featClassId
          || cls.subclassDefinition?.id === featClassId);
        if (!klass) {
          logger.info(`Unable to determine class for optional feature ${foundry.utils.getProperty(feat, "name")}, you might not have a suitable subclass`, { feat, this: this, requiredLevel });
          return false;
        }
        return klass.level >= requiredLevel;
      });
  }

  async _buildOptionalClassFeatures({ type = "features", requireLevel = true }: {
    type?: keyof CharacterFeatureFactory["parsed"];
    requireLevel?: boolean;
  } = {}) {
    // optional class features
    logger.debug("Parsing optional class features");
    if (this.ddbData.classOptions) {
      const options = this.getValidOptionalClassFeatures({ requireLevel })
        .filter((feat) => CharacterFeatureFactory.includedFeatureNameCheck(feat.name));
      for (const feat of options) {
        logger.debug(`Parsing Optional Feature ${feat.name}`);
        const featClassId = foundry.utils.getProperty(feat, "classId") as number;
        const klass = this.ddbData.character.classes.find((cls) => cls.definition.id === featClassId
          || cls.subclassDefinition?.id === featClassId);
        if (!klass) {
          logger.warn(`Unable to determine class for optional feature ${feat.name}, skipping`, { feat });
          continue;
        }
        const flags = {
          "ddbimporter": {
            class: klass.definition.name,
            classId: klass.definition.id,
            optionalFeature: true,
          },
        };
        const feats = await this.getFeaturesFromDefinition(feat, "class", flags);
        this.parsed[type].push(...feats);
      };
    }
  }

  _setLevelScales(type: keyof CharacterFeatureFactory["parsed"] = "features") {
    for (const feature of this.parsed[type] as (T5eFeatureMixinDataTypes)[]) {
      CharacterFeatureFactory.applyLevelScale(feature, this.ddbCharacter.raw.classes);
    }
  }

  /**
   * The class or subclass carrying a dice ScaleValue named like the feature, looked up on the
   * feature's own class and subclass before the character's other classes, so a multiclass
   * character with two same-named scales gets its own. Number, distance and other scale types
   * count uses, points, dice pools or ranges (Channel Divinity, Moxie, Infernal Conduit) and are
   * never damage.
   */
  static findLevelScaleClass(
    feature: T5eFeatureMixinDataTypes,
    classes: (I5eClassItem | I5eSubclassItem)[],
  ): I5eClassItem | I5eSubclassItem | undefined {
    const featureName = utils.referenceNameString(feature.name).toLowerCase();
    const ownNames = [feature.flags?.ddbimporter?.subClass, feature.flags?.ddbimporter?.class].filter(Boolean);
    const ordered = [
      ...classes.filter((klass) => ownNames.includes(klass.name)),
      ...classes.filter((klass) => !ownNames.includes(klass.name)),
    ];
    return ordered.find((klass) =>
      Object.values(klass.system.advancement ?? {}).some((advancement) =>
        advancement.type === "ScaleValue"
        && advancement.configuration?.identifier === featureName
        && (advancement as I5eAdvancementScaleValue).configuration?.type === "dice",
      ));
  }

  /** A damage part the scale may fill: its custom formula is off or empty. */
  static isUnsetDamagePart(part: I5eDamagePart | undefined): part is I5eDamagePart {
    return !!part && (!part.custom?.enabled || !part.custom.formula);
  }

  /**
   * Upgrades the damage of a feature named like one of its class's dice ScaleValues (Dread
   * Ambusher's 2d6 becoming 2d8 at 11th level) to that scale. Only the first part of an
   * activity that already deals damage, and only while no formula has been chosen for it:
   * adding a part put damage on activities that deal none (Turn Undead), and overwriting one
   * dropped the modifiers and multipliers enrichers write (Starry Form's + Wisdom).
   */
  static applyLevelScale(
    feature: T5eFeatureMixinDataTypes,
    classes: (I5eClassItem | I5eSubclassItem)[],
  ): void {
    if (foundry.utils.hasProperty(feature, "flags.ddbimporter.skipScale")) return;
    if (DICTIONARY.parsing.levelScale.LEVEL_SCALE_EXCLUSIONS.includes(feature.name)) return;

    const scaleKlass = CharacterFeatureFactory.findLevelScaleClass(feature, classes);
    if (!scaleKlass) return;

    const featureName = utils.referenceNameString(feature.name).toLowerCase();
    const identifier = utils.referenceNameString(scaleKlass.system.identifier ?? "").toLowerCase();
    const damage = SystemHelpers.buildDamagePart({
      damageString: `@scale.${identifier}.${featureName}`,
    });
    if (foundry.utils.hasProperty(feature, "system.damage.base")) {
      const base = foundry.utils.getProperty(feature, "system.damage.base") as I5eDamagePart | undefined;
      if (CharacterFeatureFactory.isUnsetDamagePart(base)) {
        foundry.utils.setProperty(feature, "system.damage.base.custom", damage.custom);
      }
    } else if (foundry.utils.hasProperty(feature, "system.activities")) {
      for (const activity of Object.values(feature.system.activities)) {
        if (!("damage" in activity) || !activity.damage) continue;
        const part = activity.damage.parts?.[0];
        if (CharacterFeatureFactory.isUnsetDamagePart(part)) part.custom = damage.custom;
      }
    }
  }


  async _buildClassFeatures() {
    logger.debug("Parsing class and subclass features");
    this._ddbClassFeatures = new DDBClassFeatures({
      ddbCharacter: this.ddbCharacter,
      ddbData: this.ddbData,
      rawCharacter: this.rawCharacter,
    });
    await this._ddbClassFeatures.build();
    await this._buildOptionalClassFeatures();

    logger.debug("ddbClassFeatures._buildClassFeatures", {
      ddbClassFeature: this._ddbClassFeatures,
      this: this,
    });

    // now we loop over class features and add to list, removing any that match racial traits, e.g. Darkvision
    logger.debug("Removing matching traits");
    this._ddbClassFeatures.data.forEach((doc) => {
      CharacterFeatureFactory.mergeClassFeature(this.parsed.features, doc);
    });
  }

  /**
   * A FORCE_DUPLICATE_OVERWRITE copy replaces the surviving feature's text and hands over its
   * summon link: DDB's sheet-hidden Vestige Companion copy is the one carrying the stat block, so
   * the actors it parsed would otherwise be dropped with it. Shared by every duplicate pass
   * (DDBClassFeatures' class and subclass passes run before the factory's).
   */
  static overwriteDuplicateFeature(existingFeature: T5eFeatureMixinDataTypes, doc: T5eFeatureMixinDataTypes): void {
    if (existingFeature.system.description) {
      existingFeature.system.description.value = `${doc.system.description?.value ?? ""}`;
    }
    if ("activities" in existingFeature.system && "activities" in doc.system) {
      DDBChoiceFeature.foldChoiceSummons(existingFeature.system.activities, doc.system.activities);
    }
  }

  /**
   * Adds a built class feature to the list, or folds it into a same-named feature already there:
   * a second class contributing the feature appends its text under a class heading, a
   * FORCE_DUPLICATE_OVERWRITE name replaces the text outright, and an exact duplicate is dropped.
   * An overwriting copy also hands over its summon link: DDB's sheet-hidden Vestige Companion copy
   * is the one carrying the stat block, so its parsed actors would otherwise be lost with it.
   */
  static mergeClassFeature(features: T5eFeatureMixinDataTypes[], doc: T5eFeatureMixinDataTypes): void {
    const forceFeatureClassMatch = CharacterFeatureFactory.FORCE_FEATURE_CLASS_MATCH.includes(doc.flags.ddbimporter?.originalName ?? doc.name);
    const existingFeature = CharacterFeatureFactory.getNameMatchedFeature(features, doc, { matchClass: forceFeatureClassMatch });
    const duplicateCheckName = CharacterFeatureFactory.duplicateCheckName(doc);
    const duplicateFeature = CharacterFeatureFactory.isDuplicateFeature(features, doc)
      || CharacterFeatureFactory.FORCE_DUPLICATE_FEATURE.includes(duplicateCheckName);
    if (existingFeature && !duplicateFeature) {
      if (CharacterFeatureFactory.FORCE_DUPLICATE_OVERWRITE.includes(duplicateCheckName)) {
        CharacterFeatureFactory.overwriteDuplicateFeature(existingFeature, doc);
      } else {
        const klassAdjustment = `<h3>${doc.flags.ddbimporter?.dndbeyond?.class}</h3>${doc.system.description?.value ?? ""}`;
        if (existingFeature.system.description) existingFeature.system.description.value += klassAdjustment;
      }
    } else if (!existingFeature) {
      features.push(doc);
    }
  }


  async processFeatures() {
    // const ddbFeatures = new DDBFeatures({
    //   ddbCharacter: this.ddbCharacter,
    //   ddbData: this.ddbData,
    //   rawCharacter: this.rawCharacter,
    // });

    // await CharacterFeatureFactory.build();
    // this.processed.features = CharacterFeatureFactory.data;
    await this._buildRacialTraits();
    await this._buildClassFeatures();
    await this._addFeats();
    await this._addBackground();

    this._setLevelScales();

    for (const feature of this.parsed.features) {
      await DDBFeatureMixin.finalFixes(feature);
    }
    this.processed.features = foundry.utils.deepClone(this.parsed.features);

    this.updateIds("features");

  }


  // helpers

  async getFeatureFromAction({
    action, type, isAttack = null, manager = null, extraFlags = {}, enricher = null, usesOnActivity = undefined,
  }: {
    action: TDDBActionTypes;
    type?: IActionTypes | null;
    isAttack?: boolean | null;
    manager?: DDBSummonsManager | null;
    extraFlags?: IItemFlagConfig;
    enricher?: TDDBFeatureMixinEnrichers;
    usesOnActivity?: boolean | undefined;
  }) {
    const isAttackAction = isAttack ?? DDBDataUtils.displayAsAttack(this.ddbData, action, this.rawCharacter);
    const fallbackActionSource = "actionSource" in action && action.actionSource ? action.actionSource : "class";
    const ddbAction = isAttackAction
      ? new DDBAttackAction({
        ddbCharacter: this.ddbCharacter,
        ddbData: this.ddbData,
        ddbDefinition: action,
        rawCharacter: this.rawCharacter,
        type: type ?? fallbackActionSource,
        extraFlags,
        enricher,
        usesOnActivity,
      })
      : new DDBAction({
        ddbCharacter: this.ddbCharacter,
        ddbData: this.ddbData,
        ddbDefinition: action,
        rawCharacter: this.rawCharacter,
        type: type ?? fallbackActionSource,
        extraFlags,
        enricher,
        usesOnActivity,
      });
    if (manager) ddbAction.enricher.manager = manager;
    logger.debug(`Building Action ${action.name}`, { ddbAction, isAttackAction });
    await ddbAction.loadEnricher();
    await ddbAction.build();
    return ddbAction.data;
  }

  getActions({ name, type }: { name: string; type: IActionTypes }): IDDBAction[] {
    const nameMatchedActions = this.ddbData.character.actions[type].filter((a) => utils.nameString(a.name) === utils.nameString(name));
    const levelAdjustedActions = nameMatchedActions.length > 1
      ? nameMatchedActions.filter((a) =>
        type !== "class"
          || this._highestLevelActionFeature(a, type)?.definition?.id === a.componentId,
      )
      : nameMatchedActions;

    const actions = levelAdjustedActions.map((a) => {
      a.actionSource = type;
      return a;
    }) as IDDBAction[];
    return actions;
  }

  // compendium additions

  static FEATURE_HANDLER_OPTIONS = {
    recursive: false,
    filterDuplicates: false,
    deleteBeforeUpdate: false,
    matchFlags: ["id", "is2014"],
    useCompendiumFolders: true,
    indexFilter: {
      fields: [
        "name",
        "flags.ddbimporter",
        "system.type.subtype",
      ],
    },
  };

  static TRAIT_HANDLER_OPTIONS = {
    recursive: false,
    matchFlags: ["id", "groupName", "isLineage", "is2014"],
    useCompendiumFolders: true,
    deleteBeforeUpdate: false,
    filterDuplicates: false,
    indexFilter: {
      fields: [
        "name",
        "flags.ddbimporter",
      ],
    },
  };

  static FEAT_HANDLER_OPTIONS = {
    recursive: false,
    deleteBeforeUpdate: false,
    matchFlags: ["id", "is2014"],
  };

  static _stripAdvancementValues<T extends TAll5eDocuments>(doc: T): T {
    if (!("advancement" in doc.system)) return doc;
    if (!doc.system.advancement) return doc;
    for (const [id, advancement] of Object.entries(doc.system.advancement) as [string, any][]) {
      delete advancement.value;
      doc.system.advancement[id] = advancement;
    }
    return doc;
  }

  /**
   * Filter & clean documents into per-type buckets and store on
   * pendingCompendiumDocuments. Does not touch any compendium.
   */
  collectCompendiumDocuments(compendiumImportTypes = ["features", "traits", "feats", "backgrounds"]) {
    const documents = [];
    documents.push(...foundry.utils.deepClone(this.data.features));
    documents.push(...foundry.utils.deepClone(this.data.actions));

    const featTypeDocs = documents.filter((doc) => ["feat", "weapon"].includes(doc.type));

    if (compendiumImportTypes.some((c) => ["features"].includes(c))) {
      for (const classDef of this.ddbData.character.classes) {
        // no source data: treat as 2024 (matches the custom content convention)
        const version = (DDBSources.homebrewIs2014(classDef.definition)
          ?? classDef.definition.sources?.every((s) => DDBSources.is2014Source(s)))
          ? "2014"
          : "2024";
        this.pendingCompendiumDocuments.classMeta.push({
          name: classDef.definition.name,
          classId: classDef.definition.id ?? null,
          version,
          subclassName: classDef.subclassDefinition
            ? classDef.subclassDefinition.name.replace("(2014)", "").trim()
            : null,
        });
      }

      const classFeatures = featTypeDocs.filter((doc) =>
        ["class", "subclass"].includes(foundry.utils.getProperty(doc, "flags.ddbimporter.type") as string)
        && !foundry.utils.getProperty(doc, "flags.ddbimporter.infusionFeature"),
      ).map((doc) => CharacterFeatureFactory._stripAdvancementValues(doc));
      this.pendingCompendiumDocuments.features.push(...classFeatures);
    }

    if (compendiumImportTypes.some((c) => ["traits", "species"].includes(c))) {
      const traitFeatures = featTypeDocs.filter((doc) =>
        ["race", "trait", "species"].includes(foundry.utils.getProperty(doc, "flags.ddbimporter.type") as string),
      ).map((doc) => CharacterFeatureFactory._stripAdvancementValues(doc));
      this.pendingCompendiumDocuments.traits.push(...traitFeatures);
      this.pendingCompendiumDocuments.raceFolderSources.push(this.ddbCharacter.raw.race);
      this.pendingCompendiumDocuments.raceFolderSources.push(...traitFeatures);
    }

    if (compendiumImportTypes.includes("feats")) {
      const featFeatures = featTypeDocs.filter((doc) =>
        ["feat"].includes(foundry.utils.getProperty(doc, "flags.ddbimporter.type") as string)
        && !foundry.utils.hasProperty(doc, "flags.ddbimporter.dndbeyond.choice"),
      ).map((doc) => CharacterFeatureFactory._stripAdvancementValues(doc));
      this.pendingCompendiumDocuments.feats.push(...featFeatures);
    }

    if (compendiumImportTypes.includes("backgrounds")) {
      const backgroundFeatures = documents.filter((doc) =>
        ["background"].includes(foundry.utils.getProperty(doc, "flags.ddbimporter.type") as string)
        && !foundry.utils.hasProperty(doc, "flags.ddbimporter.dndbeyond.choice"),
      ).map((doc) => CharacterFeatureFactory._stripAdvancementValues(doc));
      this.pendingCompendiumDocuments.backgrounds.push(...backgroundFeatures);
    }

    return this.pendingCompendiumDocuments;
  }

  /**
   * Write a previously-collected pending bundle to the compendiums.
   * Used by both per-character imports and the bulk DDBMuleHandler flush.
   */
  static async writePendingCompendiumDocuments(pending: {
    features: T5eFeatureMixinDataTypes[];
    traits: T5eFeatureMixinDataTypes[];
    feats: T5eFeatureMixinDataTypes[];
    backgrounds: T5eFeatureMixinDataTypes[];
    classMeta: { name: string; version: string; subclassName: string | null; classId?: number | null }[];
    raceFolderSources: any[];
  }, updateFeatures: boolean, compendiumImportTypes = ["features", "traits", "feats", "backgrounds"]) {
    if (compendiumImportTypes.some((c) => ["features"].includes(c)) && pending.features.length > 0) {
      const featureCompendiumFolders = new DDBCompendiumFolders("features");
      await featureCompendiumFolders.loadCompendium("features");

      const seenClassFolders = new Set<string>();
      const seenSubclassFolders = new Set<string>();
      for (const meta of pending.classMeta) {
        const classKey = `${meta.name}|${meta.version}|${meta.classId}`;
        if (!seenClassFolders.has(classKey)) {
          seenClassFolders.add(classKey);
          await featureCompendiumFolders.createClassFeatureFolder(meta.name, meta.version, meta.classId);
        }
        if (meta.subclassName) {
          const subKey = `${meta.subclassName}|${meta.name}|${meta.version}|${meta.classId}`;
          if (!seenSubclassFolders.has(subKey)) {
            seenSubclassFolders.add(subKey);
            await featureCompendiumFolders.createSubClassFeatureFolder(meta.subclassName, meta.name, meta.version, meta.classId);
          }
        }
      }

      const klassNames = Array.from(new Set(pending.classMeta.map((m) => m.name)));
      for (const klassName of klassNames) {
        const classFeatures = pending.features.filter((doc) =>
          klassName === foundry.utils.getProperty(doc, "flags.ddbimporter.class")
          || klassName === foundry.utils.getProperty(doc, "flags.ddbimporter.dndbeyond.class"),
        );
        if (classFeatures.length === 0) continue;
        logger.debug(`Adding class features for ${klassName} to the class compendium`, { classFeatures });
        const featureHandler = await DDBItemImporter.buildHandler(
          "features", classFeatures, updateFeatures, CharacterFeatureFactory.FEATURE_HANDLER_OPTIONS,
        );
        await featureHandler.buildIndex(CharacterFeatureFactory.FEATURE_HANDLER_OPTIONS.indexFilter);
      }
    }

    if (compendiumImportTypes.some((c) => ["traits", "species"].includes(c)) && pending.traits.length > 0) {
      const traitCompendiumFolders = new DDBCompendiumFolders("traits");
      await traitCompendiumFolders.loadCompendium("traits");
      for (const source of pending.raceFolderSources) {
        if (!source) continue;
        await traitCompendiumFolders.createSubTraitFolders(source);
      }
      logger.debug(`Adding species traits to the species compendium`, { traitFeatures: pending.traits });
      const traitHandler = await DDBItemImporter.buildHandler(
        "trait", pending.traits, updateFeatures, CharacterFeatureFactory.TRAIT_HANDLER_OPTIONS,
      );
      await traitHandler.buildIndex(CharacterFeatureFactory.TRAIT_HANDLER_OPTIONS.indexFilter);
    }

    if (compendiumImportTypes.includes("feats") && pending.feats.length > 0) {
      const featCompendiumFolders = new DDBCompendiumFolders("feats");
      await featCompendiumFolders.loadCompendium("feats");
      for (const feat of pending.feats) {
        await featCompendiumFolders.createFeatFolder(feat as unknown as I5eFeatItem);
      }
      logger.debug(`Adding feats to the feats compendium`, { featFeatures: pending.feats });
      const featHandler = await DDBItemImporter.buildHandler(
        "feats", pending.feats, updateFeatures, CharacterFeatureFactory.FEAT_HANDLER_OPTIONS,
      );
      await featHandler.buildIndex();
    }

    if (compendiumImportTypes.includes("backgrounds") && pending.backgrounds.length > 0) {
      const backgroundCompendiumFolders = new DDBCompendiumFolders("backgrounds");
      await backgroundCompendiumFolders.loadCompendium("backgrounds");
      for (const feature of pending.backgrounds) {
        await backgroundCompendiumFolders.createBackgroundFolder(feature as unknown as I5eBackgroundItem);
      }
      logger.debug(`Adding backgrounds to the backgrounds compendium`, { backgroundFeatures: pending.backgrounds });
      const backgroundHandler = await DDBItemImporter.buildHandler(
        "background", pending.backgrounds, updateFeatures, CharacterFeatureFactory.FEAT_HANDLER_OPTIONS,
      );
      await backgroundHandler.buildIndex();
    }
  }

  async addToCompendiums(update: boolean | null = null, compendiumImportTypes = ["features", "traits", "feats", "backgrounds"], { collectOnly = false } = {}) {
    logger.verbose("Adding features to compendiums", { update, compendiumImportTypes, collectOnly, this: this });

    this.collectCompendiumDocuments(compendiumImportTypes);
    if (collectOnly) return;

    await CharacterFeatureFactory.writePendingCompendiumDocuments(
      this.pendingCompendiumDocuments,
      update ?? false,
      compendiumImportTypes,
    );
  }


  filterActionFeatures() {
    const alwaysUseFeatureDescription = true;


    this.data.actions = this.processed.actions.map((action) => {
      const originalActionName = foundry.utils.getProperty(action, "flags.ddbimporter.originalName") as string ?? action.name;
      const featureMatch = this.processed.features.find((feature) => {
        const originalFeatureName = foundry.utils.getProperty(feature, "flags.ddbimporter.originalName") as string ?? feature.name;
        const featureNamePrefix = originalFeatureName.split(":")[0].trim();
        const replaceRegex = new RegExp(`${utils.regexSanitizeString(featureNamePrefix)}(?:\\s*)-`);
        const featureFlagType = foundry.utils.getProperty(feature, "flags.ddbimporter.type") as string;
        const actionFlagType = foundry.utils.getProperty(action, "flags.ddbimporter.type") as string;
        const replacedActionName = originalActionName.replace(replaceRegex, `${featureNamePrefix}:`);
        // console.warn(`Checking "${originalActionName}" against "${originalFeatureName}"`, {
        //   action,
        //   feature,
        //   replacedActionName,
        //   originalFeatureName,
        //   featureFlagType,
        //   actionFlagType,
        //   nameMatch: originalFeatureName === originalActionName
        //     || replacedActionName === originalFeatureName,
        //   flagMatch: featureFlagType === actionFlagType,
        // });
        return (
          originalFeatureName === originalActionName
          || replacedActionName === originalFeatureName
          || feature.name === action.name
          || replacedActionName === feature.name
        )
        && featureFlagType === actionFlagType;
      });
      if (featureMatch) {
        const originalFeatureName = foundry.utils.getProperty(featureMatch, "flags.ddbimporter.originalName") ?? featureMatch.name;
        foundry.utils.setProperty(action, "flags.ddbimporter.featureNameMatch", originalFeatureName);
        if (action.system.description && featureMatch.system.description) {
          if (action.system.description.value === "" || alwaysUseFeatureDescription) {
            action.system.description.value = featureMatch.system.description.value;
          }

          if (action.system.description.chat === "") {
            action.system.description.chat = featureMatch.system.description.chat;
          }
        }

        action.system.source = featureMatch.system.source;
        // the ruleset flags go with the source: compendium matching reads is2014, so an action left
        // 2014 under a 2024 feature's source would match (and update) the legacy compendium entry
        for (const flag of ["is2014", "is2024", "legacy"] as const) {
          const value = featureMatch.flags.ddbimporter?.[flag];
          if (value !== undefined) foundry.utils.setProperty(action, `flags.ddbimporter.${flag}`, value);
        }
        foundry.utils.setProperty(action, "flags.ddbimporter.sourceId", featureMatch.flags.ddbimporter?.sourceId);
        foundry.utils.setProperty(action, "flags.ddbimporter.sourceCategory", foundry.utils.getProperty(featureMatch, "flags.ddbimporter.sourceCategoryId"));

        foundry.utils.setProperty(action, "flags.ddbimporter.featureMeta", featureMatch.flags.ddbimporter);

        // the action replaces the feature in the output, so standalone (compendium)
        // effects stashed during the feature's enrichment must survive on the action
        DDBEffectImporter.mergeStandaloneEffects(action, featureMatch);

        logger.debug(`Found match for ${originalActionName} and ${featureMatch.name}`, {
          action: foundry.utils.deepClone(action),
          feature: foundry.utils.deepClone(featureMatch),
        });
        if ("activities" in action.system && "activities" in featureMatch.system) {
          if (Object.keys(action.system.activities).length === 0) {
            for (const [key, activity] of Object.entries(featureMatch.system.activities)) {
              // console.warn(`Checking activity ${key}`, activity);
              if (!action.system.activities[key]) {
                action.system.activities[key] = activity;
                continue;
              }
              if (action.system.activities[key] && action.system.activities[key].effects?.length === 0) {
                action.system.activities[key].effects = featureMatch.system.activities[key].effects;
              }
            }
          } else {
            for (const key of Object.keys(featureMatch.system.activities)) {
              if (action.system.activities[key] && action.system.activities[key].effects?.length === 0) {
                action.system.activities[key].effects = featureMatch.system.activities[key].effects;
              }
            }
          }

          if (Object.keys(featureMatch.system.activities).length === 0
            && Object.keys(action.system.activities).length > 0
            && featureMatch.effects
            && featureMatch.effects.length > 0
            && action.effects
            && action.effects.length === 0
          ) {
            for (const key of Object.keys(action.system.activities)) {
              if (foundry.utils.getProperty(action.system.activities[key], "flags.ddbimporter.noeffect")) continue;
              const effects = [];
              for (const effect of featureMatch.effects) {

                if (effect.transfer) continue;

                if (foundry.utils.getProperty(effect, "flags.ddbimporter.noeffect")) continue;
                const activityNameRequired = foundry.utils.getProperty(effect, "flags.ddbimporter.activityMatch");

                if (activityNameRequired && action.system.activities[key].name !== activityNameRequired) continue;
                const effectId = effect._id ?? foundry.utils.randomID();
                effect._id = effectId;
                effects.push({ _id: effectId });
              }
              action.system.activities[key].effects = effects;
            }
          }
        }

        if (action.effects && action.effects.length === 0
          && featureMatch.effects && featureMatch.effects.length > 0
        ) {

          action.effects = featureMatch.effects;
          const newFlags = foundry.utils.duplicate(featureMatch.flags);

          delete newFlags.ddbimporter;
          foundry.utils.mergeObject(action.flags, newFlags, { overwrite: true, insertKeys: true, insertValues: true });
        }

        const featureMatchUsesMax = foundry.utils.getProperty(featureMatch, "system.uses.max") as string | number | null;
        if (featureMatchUsesMax
          && (utils.isString(featureMatchUsesMax)
          || !foundry.utils.getProperty(action, "system.uses.max"))
        ) {
          foundry.utils.setProperty(action, "system.uses.max", featureMatchUsesMax);
        }

        if (foundry.utils.hasProperty(featureMatch, "system.prerequisites.level")) {
          foundry.utils.setProperty(action, "system.prerequisites.level", featureMatch.system.prerequisites.level);
        }
      }
      return action;
    });

    this.data.features = this.processed.features
      .filter((feature) => {
        const originalName = foundry.utils.getProperty(feature, "flags.ddbimporter.originalName") as string ?? feature.name;

        if (DDBAction.KEEP_ACTIONS.includes(originalName)) return true;
        const is2024 = foundry.utils.getProperty(feature, "flags.ddbimporter.is2024");
        if (DDBAction.KEEP_ACTIONS_2024.includes(originalName) && is2024) return true;
        return !this.data.actions.some((action) =>
          ((foundry.utils.getProperty(action, "flags.ddbimporter.originalName") as string ?? action.name).trim().toLowerCase() === originalName.trim().toLowerCase()
          || foundry.utils.getProperty(action, "flags.ddbimporter.featureNameMatch") === originalName)
          && foundry.utils.getProperty(action, "flags.ddbimporter.isCustomAction") !== true
          && foundry.utils.getProperty(feature, "flags.ddbimporter.type") === foundry.utils.getProperty(action, "flags.ddbimporter.type"),
        );
      });

  }


  async addSpellAdvancement({
    feature, type, addToAdvancements = true, advancementsOnlyForLimitedUses = false,
  }: { feature: T5eFeatureMixinDataTypes; type: TGrantedSpellTypeOrigins; addToAdvancements?: boolean; advancementsOnlyForLimitedUses?: boolean },
  ) {
    await AdvancementHelper.addSpellAdvancement({
      ddbParser: this,
      feature,
      type,
      addToAdvancements,
      advancementsOnlyForLimitedUses,
    });
  }

  /** Adds the spell advancements of every processed feature of one granted-spell origin type. */
  async _addSpellAdvancementsForType(type: TGrantedSpellTypeOrigins) {
    logger.debug(`Adding spell advancements for type ${type}`, { type, this: this });
    if (!this.spellsGranted[type]) this.spellsGranted[type] = [];
    const featuresToCheck: { feature: T5eFeatureMixinDataTypes; type: TGrantedSpellTypeOrigins; version: T5eRulesVersion }[] = [];
    for (const feature of this.processed.features) {
      if (foundry.utils.getProperty(feature, "flags.ddbimporter.type") !== type) continue;

      // console.warn(`Adding spell advancements for feature ${feature.name} of type ${type}`, {
      //   feature: foundry.utils.deepClone(feature),
      //   type,
      //   addToAdvancements: true,
      //   advancementsOnlyForLimitedUses: type === "race",
      // });

      await this.addSpellAdvancement({
        feature,
        type,
        addToAdvancements: true,
        advancementsOnlyForLimitedUses: type === "race",
      });
      featuresToCheck.push({
        feature,
        type,
        version: feature.system.source?.rules ?? (utils.getSetting<string>("rulesVersion", "dnd5e") === "modern" ? "2024" : "2014"),
      });
    }

    // console.warn("Features to check", {
    //   featuresToCheckDeep: foundry.utils.deepClone(featuresToCheck),
    //   this: this,
    //   grantedSpells: this.spellsGranted[type],
    // });
    for (const spell of this.ddbCharacter._spellParser._granted[type] ?? []) {
      const spellName = foundry.utils.getProperty(spell, "flags.ddbimporter.originalName") as string ?? spell.name;
      // a second pass over the same type must not put the spell on the sheet again
      if (this.ddbCharacter.raw.spells.includes(spell)) continue;

      if (this.spellsGranted[type].some((sg) =>
        featuresToCheck.some((f) => {
          return spell.flags.ddbimporter?.dndbeyond?.lookupName === (foundry.utils.getProperty(f.feature, "flags.ddbimporter.originalName") ?? f.feature.name)
          && spell.flags.ddbimporter?.dndbeyond?.lookup?.startsWith(type)
          && f.feature.name === sg.feature;
          // if (f.feature.name !== sg.feature) return false;
          // return sg.use2024Spells ? spell.system.source.rules === "2024" : spell.system.source.rules === "2014";
        })
        && sg.spells.includes(spellName.toLowerCase()))
      ) {
        // console.warn(`Spell ${spell.name} already granted via feature, skipping`, {
        //   spell,
        //   allwaysPrepared: spell.system.prepared ===  CONFIG.DND5E.spellPreparationStates.always.value,
        //   method: spell.system.method,
        // });
        if (spell.system.prepared ===  CONFIG.DND5E.spellPreparationStates.always.value && !["innate", "atwill"].includes(spell.system.method)) {
          logger.debug(`Spell ${spell.name} already granted via feature but is always prepared, adding for spell list`);
          this.ddbCharacter.raw.spells.push(spell);
        } else {
          logger.debug(`Spell ${spell.name} already granted via feature, skipping`);
        }
        continue;
      }
      logger.debug(`Adding spell ${spell.name} directly as not granted via feature`);
      this.ddbCharacter.raw.spells.push(spell);
    }
  }

  async addSpellAdvancements() {
    const types = Object.keys(this.ddbCharacter._spellParser._granted) as TGrantedSpellTypeOrigins[];
    logger.debug("Adding Spell Advancements from Feature Factory", { types, this: this });
    for (const type of types) {
      this.spellsGranted[type] = [];
      await this._addSpellAdvancementsForType(type);
    }
  }

}
