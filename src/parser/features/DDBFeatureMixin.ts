import { DICTIONARY } from "../../config/_module";
import { utils, logger, DDBSources, DDBSimpleMacro } from "../../lib/_module";
import { DDBFeatureActivity } from "../activities/_module";
import DDBCompanionFactory from "../companions/DDBCompanionFactory";
import DDBSummonsManager from "../companions/DDBSummonsManager";
import {
  DDBGenericEnricher,
  Effects,
  DDBFeatEnricher,
  DDBSpeciesTraitEnricher,
  DDBClassFeatureEnricher,
  DDBBackgroundEnricher,
} from "../enrichers/_module";
import DDBActivityFactoryMixin from "../activities/mixins/DDBActivityFactoryMixin";
import {
  DDBDataUtils,
  DDBDescriptions,
  DDBModifiers,
  DDBTable,
  DDBTemplateStrings,
  SpeciesLineage,
  SystemHelpers,
} from "../lib/_module";
import type DDBCharacter from "../DDBCharacter";
import { type IDDBSourceResponse } from "../../lib/DDBSources";

interface IDDBFeatureMixinActionType {
  class?: {
    componentId: number;
  };
  race?: boolean | object;
  feat?: boolean | object;
}

type TDocumentType = Extract<TFeatureType, "background" | "feat"> | "weapon";


interface IDDBFeatureMixin {
  ddbData: IDDBData;
  ddbDefinition: TDDBFeatureMixinFeatures | TDDBFeatureMixinDefinitions | TDDBActionTypes;
  type: IActionTypes;
  source?: IDDBSourceResponse | string | null;
  documentType?: TDocumentType;
  rawCharacter?: I5ePCData | null;
  activityType?: IDDBActivityType | null;
  extraFlags?: IItemFlagConfig;
  enricher?: TDDBFeatureMixinEnrichers | null;
  ddbCharacter?: DDBCharacter | null;
  fallbackEnricher?: string | null;
  usesOnActivity?: boolean;
  isMuncher?: boolean;
}

export default class DDBFeatureMixin extends DDBActivityFactoryMixin<TDocumentType> {

  static LEVEL_SCALE_EXCLUSIONS = DICTIONARY.parsing.levelScale.LEVEL_SCALE_EXCLUSIONS;
  static LEVEL_SCALE_INFUSIONS = DICTIONARY.parsing.levelScale.LEVEL_SCALE_INFUSIONS;
  static NATURAL_WEAPONS = DICTIONARY.parsing.levelScale.NATURAL_WEAPONS;
  static SPECIAL_ADVANCEMENTS = DICTIONARY.parsing.levelScale.SPECIAL_ADVANCEMENTS;
  static UTILITY_FEATURES = DICTIONARY.parsing.levelScale.UTILITY_FEATURES;

  /**
   * Effect-owned modifier subtypes that a feature whose choice children are never built inherits
   * from those children, see _suppressedChoiceModifiers. Widen only after checking the parent's
   * enricher does not already automate the same thing.
   */
  static SUPPRESSED_CHOICE_EFFECT_MODIFIERS: { type: string; subType: string }[] = [
    { type: "bonus", subType: "unarmed-attacks" },
  ];

  DDB_TYPE_ENRICHERS: Record<string, new (...args: any[]) => TDDBEnricher> = {
    class: DDBClassFeatureEnricher,
    race: DDBSpeciesTraitEnricher,
    feat: DDBFeatEnricher,
    other: DDBGenericEnricher,
    background: DDBBackgroundEnricher,
  };

  // Properties set in constructor / _init / _prepare
  ddbCharacter: DDBCharacter | null;
  name: string;
  originalName: string;
  declare type: IActionTypes;
  isMuncher: boolean;
  identifier: string;
  // assigned by _getRules() in the constructor before any read
  legacy!: boolean;
  is2014!: boolean;
  is2024!: boolean;
  isClass2014!: boolean;
  naturalWeapon: boolean;
  isAction: boolean;
  excludedScale: boolean;
  levelScaleInfusion: boolean;
  scaleValueLink: string;
  useScaleValueLink: boolean;
  scaleValueIsDice: boolean;
  scaleValueCurrent: number | null;
  excludedScaleUses: boolean;
  scaleValueUsesLink: string;
  useUsesScaleValueLink: boolean;
  tagType: string;
  snippet: string;
  description: string;
  // when set, replaces the DDB definition description in getDescription(). Used by
  // REPLACE_DESCRIPTION_WITH_CHOICES features whose DDB description dumps every option.
  descriptionOverride: string | null = null;
  resourceCharges: number | null;
  ddbFeature: TDDBFeatureMixinAll;
  // current choice option context, set transiently during DDBChoiceFeature.build()
  _currentChoice: IDDBChoiceResult | null;
  declare ddbDefinition: TDDBFeatureMixinDefinitions;
  declare data: T5eFeatureMixinDataTypes;
  rawCharacter: I5ePCData;
  source: IDDBSourceResponse | string | null;
  fallbackEnricher: string | null;
  _parent: IDDBClassFeature | IDDBRacialTrait | undefined;
  _class: IDDBClass | undefined;
  klass: string | undefined;
  subKlass: string | undefined;
  species: string | IDDBSpeciesFlagInfo | undefined;
  // assigned by _checkSummons() in the constructor before any read
  isCompanionFeature!: boolean;
  isCompanionFeatureOption!: boolean;
  isCompanionFeature2014!: boolean;
  isCompanionFeature2024!: boolean;
  isCRSummonFeature2014!: boolean;
  isCRSummonFeature2024!: boolean;
  isSummons!: boolean;
  // recorded by _generateLimitedUse() but never read back
  _generatedUses?: I5eSystemLimitedUses;
  /**
   * Ids of activities whose consumption came out empty only because the document
   * had no uses when the activity was built. Reconciled in _final(), once an
   * enricher override has had its chance to supply uses.
   */
  _activitiesAwaitingUses = new Set<string>();
  /** Uses read from the feature text by getDescriptionLimitedUses, not from DDB. */
  usesFromDescription = false;
  /** A choice option's parent text, read for a limit when the option text states none. */
  limitParentDescription = "";
  // assigned by _generateActionTypes() via _prepare() in the constructor
  _actionType!: IDDBFeatureMixinActionType;
  _descriptionSave: I5eActivitySave | null = null;
  extraFlags: IItemFlagConfig;
  declare documentType: TDocumentType;
  // set by _isCompanionFeatureOption() on a match; reads are guarded by isCompanionFeatureOption
  companionFeatureOption!: { parentFeature: string; childName: string };
  // created by createCompanionFactory() before any companion read
  ddbCompanionFactory!: DDBCompanionFactory;
  spellLinks: IDDBSpellLink[];

  _init() {
    logger.debug(`Generating Base Feature ${this.ddbDefinition.name}`);
  }

  /**
   * Find the character class a definition belongs to. DDB's classId on a
   * feature can be either the class or the subclass definition id.
   */
  _findClassForDefinition(definition: TDDBFeatureMixinDefinitions | undefined): IDDBClass | undefined {
    if (!definition) return undefined;
    const classId = "classId" in definition ? definition.classId : null;
    const className = "className" in definition ? definition.className : null;
    const subclassName = "subclassName" in definition ? definition.subclassName : null;

    return this.ddbData.character.classes.find((klass) =>
      (classId
        && (klass.definition.id === classId || klass.subclassDefinition?.id === classId))
      || (className && klass.definition.name === className
        && ((!subclassName || subclassName === "")
          || (subclassName && klass.subclassDefinition?.name === subclassName))
      ),
    );
  }

  _generateDataStub() {
    this.data = {
      _id: foundry.utils.randomID(),
      name: DDBDataUtils.getName(this.ddbData, this.ddbDefinition, this.rawCharacter),
      type: this.documentType,
      system: SystemHelpers.getTemplate(this.documentType),
      effects: [],
      flags: {
        ddbimporter: {
          id: this.ddbDefinition.id,
          entityTypeId: this.ddbDefinition.entityTypeId,
          action: this.isAction,
          // DDB uses null for unset ids; the flag types declare these optional
          // only, keep the runtime null values unchanged
          componentId: this.ddbDefinition.componentId as number | undefined,
          componentTypeId: this.ddbDefinition.componentTypeId as number | undefined,
          originalName: this.originalName,
          type: this.tagType,
          isCustomAction: this.ddbDefinition.isCustomAction,
          is2014: this.type === "class" && this._class ? this.isClass2014 : this.is2014,
          is2024: this.type === "class" && this._class ? !this.isClass2014 : !this.is2014,
          legacy: this.legacy,
        },
        infusions: { infused: false },
      },
    };
    // Spells will still have activation/duration/range/target,
    // weapons will still have range & damage (1 base part & 1 versatile part),
    // and all items will still have limited uses (but no consumption)
  }

  _generateLevelScale() {
    this.excludedScale
      = DDBFeatureMixin.LEVEL_SCALE_EXCLUSIONS.includes(this.ddbDefinition.name)
      || DDBFeatureMixin.LEVEL_SCALE_EXCLUSIONS.includes(this.data.name);
    this.levelScaleInfusion
      = DDBFeatureMixin.LEVEL_SCALE_INFUSIONS.includes(this.ddbDefinition.name)
      || DDBFeatureMixin.LEVEL_SCALE_INFUSIONS.includes(this.data.name);
    // Class features carry their scale context on the wrapper; only actions have a componentId.
    const scale = DDBDataUtils.getScaleValueString(this.ddbData, this.ddbFeature);
    this.scaleValueLink = scale.value == null ? "" : String(scale.value);
    this.scaleValueIsDice = scale.dice;
    this.scaleValueCurrent = scale.current == null ? null : Number(scale.current);
    this.useScaleValueLink
      = !this.excludedScale
      && scale.rollable
      && Boolean(this.scaleValueLink)
      && this.scaleValueLink !== "{{scalevalue-unknown}}";
  }

  _generateFlagHints() {
    // mergeObject mutates this.data.flags in place
    foundry.utils.mergeObject(this.data.flags, this.extraFlags);

    if (this._actionType.class) {
      // _actionType.class is only set when findClassByFeatureId matched during
      // _generateActionTypes, so a miss here is unexpected
      const klass = DDBDataUtils.findClassByFeatureId(this.ddbData, this._actionType.class.componentId);
      if (!klass) {
        logger.warn(`Unable to find class for class action feature ${this.data.name}`, { feature: this });
      } else {
        this.klass = klass.definition.name;
        foundry.utils.setProperty(this.data.flags, "ddbimporter.type", "class");
        foundry.utils.setProperty(this.data.flags, "ddbimporter.class", klass.definition.name);
        foundry.utils.setProperty(this.data.flags, "ddbimporter.classId", klass.definition.id);
        const subKlass = DDBDataUtils.findSubClassByFeatureId(this.ddbData, this._actionType.class.componentId);
        const subClass = subKlass
          ? foundry.utils.getProperty(subKlass, "subclassDefinition") as IDDBClassDefinition
          : undefined;
        // the subclass name, as for class features: enrichers compare it with subclass names
        this.subKlass = subClass?.name;
        if (subClass) {
          foundry.utils.setProperty(this.data.flags, "ddbimporter.subClass", subClass.name);
          foundry.utils.setProperty(this.data.flags, "ddbimporter.subClassId", subClass.id);
        }
      }
    } else if (this._actionType.race) {
      foundry.utils.setProperty(this.data.flags, "ddbimporter.type", "race");
      foundry.utils.setProperty(this.data, "flags.ddbimporter.fullRaceName", this.ddbCharacter?._ddbRace.fullName);
      foundry.utils.setProperty(this.data, "flags.ddbimporter.groupName", this.ddbCharacter?._ddbRace.groupName);
    } else if (this._actionType.feat) {
      foundry.utils.setProperty(this.data.flags, "ddbimporter.type", "feat");
    }

    // scaling details
    const klassActionComponent
      = DDBDataUtils.findComponentByComponentId(this.ddbData, this.ddbDefinition.id)
      ?? (this.ddbDefinition.componentId
        ? DDBDataUtils.findComponentByComponentId(this.ddbData, this.ddbDefinition.componentId)
        : undefined);
    if (klassActionComponent) {
      if ("levelScale" in klassActionComponent) {
        foundry.utils.setProperty(this.data.flags, "ddbimporter.dndbeyond.levelScale", klassActionComponent.levelScale);
      }
      if (klassActionComponent.definition && "levelScales" in klassActionComponent.definition) {
        foundry.utils.setProperty(
          this.data.flags,
          "ddbimporter.dndbeyond.levelScales",
          klassActionComponent.definition?.levelScales,
        );
      }
      if (klassActionComponent.definition && "limitedUse" in klassActionComponent.definition) {
        foundry.utils.setProperty(
          this.data.flags,
          "ddbimporter.dndbeyond.limitedUse",
          klassActionComponent.definition?.limitedUse,
        );
      }
    }
  }

  _generateSaveFromDescription() {
    const description = this.ddbDefinition.description ?? this.ddbDefinition.snippet ?? "";
    const textMatch = DDBDescriptions.dcParser({ text: description });
    // dcParser also matches condition-only wording ("the target has the Frightened condition"),
    // which names no saving throw; treated as a save it would build a save activity with no
    // ability on a plain attack action (Semblance of Life's Deathly Touch, third-party features).
    if (textMatch.match && textMatch.save.ability.length > 0) {
      this._descriptionSave = textMatch.save;
    } else {
      this._descriptionSave = null;
    }
  }

  _generateActionTypes() {
    this._generateSaveFromDescription();
    this._actionType = {
      class: this.ddbData.character.actions.class
        .filter((ddbAction) => DDBDataUtils.findClassByFeatureId(this.ddbData, ddbAction.componentId))
        .find((ddbAction) => {
          const name = DDBDataUtils.getName(this.ddbData, ddbAction, this.rawCharacter);
          return name === this.data.name;
        }),
      race: this.ddbData.character.actions.race.some((ddbAction) => {
        const name = DDBDataUtils.getName(this.ddbData, ddbAction, this.rawCharacter);
        return name === this.data.name;
      }),
      feat: this.ddbData.character.actions.feat.some((ddbAction) => {
        const name = DDBDataUtils.getName(this.ddbData, ddbAction, this.rawCharacter);
        return name === this.data.name;
      }),
    };
  }

  _prepare() {
    if (this.ddbDefinition.infusionFlags) {
      foundry.utils.setProperty(this.data, "flags.infusions", this.ddbDefinition.infusionFlags);
    }

    this._generateLevelScale();
    this._generateActionTypes();
    this._generateFlagHints();
  }

  _getActionParent(): IDDBClassFeature | IDDBRacialTrait | undefined {
    let parent = null;
    if (this.ddbDefinition.componentId) {
      parent = DDBDataUtils.findComponentByComponentId(this.ddbData, this.ddbDefinition.componentId);
      if (parent) return parent;
      const choiceElement = this.ddbData.character.choices[this.type]?.find(
        (c) => c.optionValue === this.ddbDefinition.componentId,
      );
      if (choiceElement) {
        parent = DDBDataUtils.findComponentByComponentId(this.ddbData, choiceElement.componentId);
      }
    }
    return parent ?? undefined;
  }

  _checkSummons() {
    this.isCompanionFeature = this._isCompanionFeature();
    this.isCompanionFeatureOption = this._isCompanionFeatureOption();

    const isCompanionFeature = this.isCompanionFeature || this.isCompanionFeatureOption;
    this.isCompanionFeature2014 = this.is2014 && isCompanionFeature;
    this.isCompanionFeature2024 = !this.is2014 && isCompanionFeature;
    this.isCRSummonFeature2014
      = this.is2014 && DICTIONARY.companions.CR_SUMMONING_FEATURES_2014.includes(this.originalName);
    this.isCRSummonFeature2024
      = !this.is2014 && DICTIONARY.companions.CR_SUMMONING_FEATURES_2024.includes(this.originalName);

    this.isSummons
      = this.isCompanionFeature2014
      || this.isCompanionFeature2024
      || this.isCRSummonFeature2014
      || this.isCRSummonFeature2024;
  }

  /**
   * The ruleset of the homebrew class, subclass or species an unsourced feature belongs to. DDB flags
   * homebrew on the class, subclass and species definitions only, never on their features and traits,
   * so those must take the owner's ruleset: the species and its trait documents are matched on it. A
   * homebrew subclass plays by its class's rules, as DDBBaseClass files it.
   * @returns {boolean | null} true for 2014, false for 2024, null when the owner is not unsourced homebrew
   */
  _ownerHomebrewIs2014(): boolean | null {
    if (this.type === "race") return DDBSources.homebrewIs2014(this.ddbData?.character?.race);
    if (this.type !== "class" || !this._class) return null;

    const classDefinition = this._class.definition;
    const classIs2014 = DDBSources.homebrewIs2014(classDefinition);
    if (classIs2014 !== null) return classIs2014;

    const subclassDefinition = this._class.subclassDefinition;
    if (!subclassDefinition || DDBSources.homebrewIs2014(subclassDefinition) === null) return null;
    // an action has no classId of its own; the class feature it hangs off does
    const parentDefinition = this._parent?.definition;
    const featureClassId = ("classId" in this.ddbDefinition ? this.ddbDefinition.classId : null)
      ?? (parentDefinition && "classId" in parentDefinition ? parentDefinition.classId : null);
    if (featureClassId !== subclassDefinition.id) return null;
    return (classDefinition.sources ?? []).every((s) => DDBSources.is2014Source(s));
  }

  /**
   * The feat a feat action belongs to. DDB gives feat actions no sources or homebrew flag of their
   * own, and `_parent` only resolves class features and species traits, so without this every feat
   * action read as 2014: a 2024 feat's action then disagreed with the feat it is built into. Matched
   * on the action's component id and type rather than `this.type`, which the enricher-built actions
   * do not always carry.
   */
  _featActionParentDefinition(): IDDBFeatDefinition | null {
    if (!this.isAction || this._parent) return null;
    const componentId = "componentId" in this.ddbDefinition ? this.ddbDefinition.componentId : null;
    const componentTypeId = "componentTypeId" in this.ddbDefinition ? this.ddbDefinition.componentTypeId : null;
    if (!componentId || !componentTypeId) return null;
    const feat = (this.ddbData?.character?.feats ?? []).find((f) =>
      f.definition.id === componentId && f.definition.entityTypeId === componentTypeId,
    );
    return feat?.definition ?? null;
  }

  _getRules() {
    const featParent = this._featActionParentDefinition();
    const sources = "sources" in this.ddbDefinition
      ? (this.ddbDefinition.sources ?? this._parent?.definition?.sources ?? featParent?.sources ?? [])
      : (this._parent?.definition?.sources ?? featParent?.sources ?? []);
    const sourceIds = sources.map((sm) => sm.sourceId);
    this.legacy = CONFIG.DDB.sources.some(
      (ddbSource) =>
        sourceIds.includes(ddbSource.id) && DICTIONARY.sourceCategories.legacy.includes(ddbSource.sourceCategoryId),
    );
    const isHomebrew = "isHomebrew" in this.ddbDefinition
      ? !!this.ddbDefinition.isHomebrew
      : !!featParent?.isHomebrew;
    // an empty source list reads as 2014 below, which is wrong for homebrew
    this.is2014 = DDBSources.homebrewIs2014({ sources, isHomebrew })
      ?? (sources.length === 0 ? this._ownerHomebrewIs2014() : null)
      ?? sources.every((s) => DDBSources.is2014Source(s));
    this.is2024 = !this.is2014;

    this.isClass2014 = this.type === "class"
      && (DDBSources.homebrewIs2014(this._class?.definition)
        ?? this._class?.definition?.sources?.every((s) => DDBSources.is2014Source(s)) ?? false);
  }

  constructor({
    ddbData,
    ddbDefinition,
    type,
    source = null,
    documentType = "feat" as const,
    rawCharacter = null,
    activityType = null,
    extraFlags = {},
    enricher = null,
    ddbCharacter = null,
    fallbackEnricher = null,
    usesOnActivity = false,
    isMuncher = false,
  }: IDDBFeatureMixin) {
    const addEffects = isMuncher
      ? utils.getSetting<boolean>("munching-policy-add-midi-effects")
      : utils.getSetting<boolean>("character-update-policy-add-midi-effects");

    super({
      enricher,
      activityGenerator: DDBFeatureActivity,
      documentType,
      useMidiAutomations: addEffects,
      usesOnActivity,
    });

    this.spellLinks = [];
    this.isAction = false;
    this.excludedScale = false;
    this.levelScaleInfusion = false;
    this.scaleValueLink = "";
    this.useScaleValueLink = false;
    this.scaleValueIsDice = false;
    this.scaleValueCurrent = null;
    this.excludedScaleUses = false;
    this.scaleValueUsesLink = "";
    this.useUsesScaleValueLink = false;
    this.tagType = "other";
    this.data = {} as any;
    this.snippet = "";
    this.description = "";
    this.resourceCharges = null;

    this.ddbCharacter = ddbCharacter;
    this.ddbData = ddbData;
    // rawCharacter defaults to null for constructor convenience, but every
    // feature parsing flow (character parse and muncher mock characters)
    // supplies one; description template parsing requires it at runtime
    this.rawCharacter = rawCharacter as I5ePCData;
    this.ddbFeature = ddbDefinition;
    this._currentChoice = null;
    this.extraFlags = extraFlags;
    this.ddbDefinition = ((foundry.utils.getProperty(ddbDefinition, "definition") ?? ddbDefinition)) as TDDBFeatureMixinDefinitions;
    this.name = utils.nameString(this.ddbDefinition.name);
    this.originalName = this.ddbData
      ? DDBDataUtils.getName(this.ddbData, this.ddbDefinition, this.rawCharacter, false)
      : utils.nameString(this.ddbDefinition.name);
    this.type = type;
    this.source = source;
    this.isMuncher = isMuncher || (this.ddbCharacter?.isMuncher ?? false);
    this._parent = this._getActionParent();
    this._init();
    // the base class field is typed non-null and treats a falsy value as unset
    if (activityType) this.activityType = activityType;

    // callers nest these under ddbimporter; the bare reads are a legacy fallback
    this.klass = this.extraFlags.ddbimporter?.class ?? (foundry.utils.getProperty(this.extraFlags, "class") as string | undefined);
    this.subKlass = this.extraFlags.ddbimporter?.subClass ?? (foundry.utils.getProperty(this.extraFlags, "subClass") as string | undefined);
    this.species = this.extraFlags.ddbimporter?.species ?? (foundry.utils.getProperty(this.extraFlags, "species") as string | IDDBSpeciesFlagInfo | undefined);

    this.identifier = this._defaultIdentifier();
    this._getRules();
    this._generateDataStub();
    this._generatePrerequisites();

    const intMatch = /^(\d+: )(.*)$/;
    const intNameMatch = intMatch.exec(this.data.name);
    if (intNameMatch) {
      this.name = intNameMatch[2].trim();
      this.data.name = intNameMatch[2].trim();
    }

    // Grim Hollow puts points in names. WHY
    const namePointRegex = /(.*) \((\d) points?\)/i;
    const nameMatch = namePointRegex.exec(this.data.name);
    if (nameMatch) {
      this.data.name = nameMatch[1];
      this.resourceCharges = Number.parseInt(nameMatch[2]);
    }

    this._prepare();

    this.naturalWeapon = DDBFeatureMixin.NATURAL_WEAPONS.includes(this.originalName);

    this._checkSummons();

    // source may arrive as a descriptive string (e.g. "Wizard : Evoker"); only
    // object sources are usable as document source data
    const localSource = (this.source && utils.isObject(this.source)
      ? this.source
      : DDBSources.parseSource(this.ddbDefinition as unknown as IDDBSourcesDefinition)) as IDDBSourceResponse;

    this.data.system.source = localSource;
    this.data.system.source.rules = this.is2014 ? "2014" : "2024";
    if (this.type === "class" && this._class) {
      this.data.system.source.rules = this.isClass2014 ? "2014" : "2024";
    }
    foundry.utils.setProperty(this.data, "flags.ddbimporter.sourceId", localSource.id);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.sourceCategory", localSource.sourceCategoryId);

    this.fallbackEnricher = fallbackEnricher;

    this.enricher
      = enricher
      ?? new this.DDB_TYPE_ENRICHERS[type]({
        activityGenerator: DDBFeatureActivity,
        fallbackEnricher: this.fallbackEnricher,
      });
  }

  hasClassFeature({ featureName, className = null, subClassName = null }: { featureName: string; className?: string | null; subClassName?: string | null }) {
    return DDBDataUtils.hasClassFeature({
      ddbData: this.ddbData,
      featureName,
      className,
      subClassName,
    });
  }

  _getClassFeatureDescription(nameMatch = false): string {
    if (!this.ddbData) return "";
    const componentId = this.ddbDefinition.componentId;
    const componentTypeId = this.ddbDefinition.componentTypeId;

    const findFeatureKlass = this.ddbData.character.classes.find((cls) =>
      cls.classFeatures.find(
        (feature) => feature.definition.id == componentId && feature.definition.entityTypeId == componentTypeId,
      ),
    );

    if (findFeatureKlass) {
      const feature = findFeatureKlass.classFeatures.find(
        (feature) =>
          feature.definition.id == componentId
          && feature.definition.entityTypeId == componentTypeId
          && (!nameMatch || (nameMatch && feature.definition.name == this.originalName)),
      );
      if (feature) {
        return DDBTemplateStrings.parse(
          this.ddbData,
          this.rawCharacter,
          feature.definition.description,
          this.ddbFeature as any,
        )?.text ?? "";
      }
    }
    return "";
  }

  _getRaceFeatureDescription(): string {
    const componentId = this.ddbDefinition.componentId;
    const componentTypeId = this.ddbDefinition.componentTypeId;

    const feature = this.ddbData.character.race.racialTraits.find(
      (trait) => trait.definition.id == componentId && trait.definition.entityTypeId == componentTypeId,
    );

    if (feature) {
      return DDBTemplateStrings.parse(this.ddbData, this.rawCharacter, feature.definition.description, this.ddbFeature)
        ?.text ?? "";
    }
    return "";
  }

  /**
   * The activation a feature's own text states, earliest mention first. 2014 text says "as an
   * action", "use your reaction" or "spend a bonus action"; 2024 text "As a Magic action", "take a
   * Reaction" or "take a Bonus Action". Each kind needs its verb: a bare "reaction" or "bonus
   * action" (the looser item wording) would read "you can't take reactions" or a rider sentence as
   * the feature's own activation. The verb must be the feature user's own: third-person "takes" /
   * "uses" / "spends" is someone else ("until someone uses an action to shake it awake", "when an
   * ally takes a Reaction"), "using" counts only as "using your reaction" ("cast it using a Bonus
   * Action instead" is a casting rule), and a negated verb ("without taking a Bonus Action",
   * "doesn't take an action") is a cost the feature waives.
   */
  static ACTIVATION_WORDING = /(?<!(?:\bwithout|\bnot|n['’]t|\bnever|\bcannot) )\b(?:as|take|taking|use|spend|using(?= your)) (?:a|an|your) (?:(?<bonus>bonus action)|(?<reaction>reaction)|(?<action>(?:magic |utilize |study |search |influence )?action\b))/i;

  getParsedActionType() {
    const description
      = this.ddbDefinition.description && this.ddbDefinition.description !== ""
        ? this.ddbDefinition.description
        : this.ddbDefinition.snippet && this.ddbDefinition.snippet !== ""
          ? this.ddbDefinition.snippet
          : null;

    if (!description) return undefined;
    // DDB marks up "As a [action]Magic[/action] action" and wraps text in tags; the words must be adjacent
    const text = description
      .replace(/\[\/?(?:action|rules|condition|save)\]/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ");
    // pcs don't have mythic
    const match = text.match(DDBFeatureMixin.ACTIVATION_WORDING);
    if (match?.groups?.bonus) return "bonus";
    if (match?.groups?.reaction) return "reaction";
    if (match?.groups?.action) return "action";

    return undefined;
  }

  static buildFullDescription(main: string, summary: string | null, title: string | null = null): string {
    let result = "";

    if (summary && !utils.stringKindaEqual(main, summary) && summary.trim() !== "" && main.trim() !== "") {
      result += summary.trim();
      result += `<br>
  <details>
    <summary>
      ${title ? title : "More Details"}
    </summary>
    <p>
      ${main.trim()}
    </p>
  </details>`;
    } else if (summary && main.trim() === "") {
      result += summary.trim();
    } else {
      result += main.trim();
    }

    return result;
  }

  getDescription({ forceFull = false, extra = "" } = {}): I5eItemDescription {
    // for now none actions probably always want the full text
    const useCombinedSetting = utils.getSetting<boolean>("character-update-policy-use-combined-description");
    const chatAdd = utils.getSetting<boolean>("add-description-to-chat");

    this.snippet
      = this.ddbDefinition.snippet && this.ddbDefinition.snippet !== ""
        ? DDBTemplateStrings.parse(this.ddbData, this.rawCharacter, this.ddbDefinition.snippet, this.ddbFeature)?.text ?? ""
        : "";
    const rawSnippet = this.ddbDefinition.snippet ? this.snippet : "";

    this.description
      = this.descriptionOverride !== null
        ? this.descriptionOverride
        : this.ddbDefinition.description && this.ddbDefinition.description !== ""
          ? DDBTemplateStrings.parse(this.ddbData, this.rawCharacter, this.ddbDefinition.description, this.ddbFeature)
            ?.text ?? ""
          : !useCombinedSetting || forceFull
            ? this.type === "race"
              ? this._getRaceFeatureDescription()
              : this._getClassFeatureDescription(!(useCombinedSetting || forceFull))
            : "";

    const extraDescription
      = extra && extra !== ""
        ? DDBTemplateStrings.parse(this.ddbData, this.rawCharacter, extra, this.ddbFeature)?.text ?? ""
        : "";

    const macroHelper = DDBSimpleMacro.getDescriptionAddition(this.originalName, "feat");
    // DDB descriptions carry instructions about DDB's own character sheet ("Deselect it
    // to end..."), which mean nothing in Foundry. Stripped here rather than per-enricher
    // because ~35 features ship one. Enricher descriptionSuffix text is appended later,
    // in addDocumentOverride, so it is never a candidate for removal.
    const stripNotes = (html: string): string =>
      utils.stripNoteBlocks(html, DICTIONARY.parsing.features.DDB_SHEET_NOTE_MARKERS);

    if (!chatAdd) {
      const snippet = utils.stringKindaEqual(this.description, rawSnippet) ? "" : rawSnippet;
      const descriptionSnippet = (!useCombinedSetting || forceFull) && this.description !== "" ? null : snippet;
      const fullDescription = DDBFeatureMixin.buildFullDescription(this.description, descriptionSnippet);

      return {
        value: stripNotes(fullDescription + extraDescription + macroHelper),
        chat: chatAdd ? stripNotes(snippet + macroHelper) : "",
      };
    } else {
      const snippet = this.description !== "" && utils.stringKindaEqual(this.description, rawSnippet) ? "" : rawSnippet;

      return {
        value: stripNotes(this.description + extraDescription + macroHelper),
        chat: stripNotes(snippet + macroHelper),
      };
    }
  }

  _generateDescription({ forceFull = false, extra = "" }: { forceFull?: boolean; extra?: string } = {}) {
    this.data.system.description = this.getDescription({ forceFull, extra });
    if (this.ddbCompanionFactory) {
      this.data.system.description.value = this.ddbCompanionFactory.rewriteStatBlocks(this.data.system.description.value);
    }

    if (!("prerequisites" in this.data.system)) return;
    const repeatableRegex = /<strong>Repeatable\.<\/strong>/i;
    if (repeatableRegex.test(this.data.system.description.value)) {
      this.data.system.prerequisites.repeatable = true;
    }
  }

  _generatePrerequisites() {
    if ("isRepeatable" in this.ddbDefinition && this.ddbDefinition.isRepeatable) {
      foundry.utils.setProperty(this.data, "system.prerequisites.repeatable", true);
    }

    const requiredLevel = foundry.utils.getProperty(this.ddbDefinition, "requiredLevel") as string;
    if (Number.isInteger(Number.parseInt(requiredLevel))) {
      foundry.utils.setProperty(this.data, "system.prerequisites.level", Number.parseInt(requiredLevel));
    } else if ("prerequisites" in this.ddbDefinition && this.ddbDefinition.prerequisites) {
      for (const prereq of this.ddbDefinition.prerequisites) {
        for (const mapping of prereq.prerequisiteMappings.filter((m) => m.type === "level")) {
          foundry.utils.setProperty(this.data, "system.prerequisites.level", mapping.value);
          break;
        }
      }
    }

    if ("prerequisites" in this.ddbDefinition && this.ddbDefinition.prerequisites) {
      for (const prereq of this.ddbDefinition.prerequisites) {
        for (const mapping of prereq.prerequisiteMappings.filter((m) => m.type === "feat")) {
          if (mapping.shouldExclude) continue;
          const prerequisites = "prerequisites" in this.data.system ? this.data.system.prerequisites : undefined;
          if (!prerequisites) {
            logger.error(`Prerequisites not set up correctly for ${this.data.name}`, this.ddbDefinition);
            continue;
          }
          prerequisites.items ??= [];
          prerequisites.items.push(DDBDataUtils.featureIdentifier(mapping.friendlySubTypeName));
        }
      }
    }

  }


  /**
   * Whether this document may read a once-per-rest limit, and a spell slot alternative to it, from
   * its own text when DDB tracks no uses. Features and their options do; DDB actions carry their
   * limits in the payload.
   */
  get parseDescriptionLimits(): boolean {
    return false;
  }

  /**
   * An enricher override that sets the feature's uses (Drake Companion clears them for activity uses)
   * lands after the activities are built, so uses read from the text first would leave those
   * activities spending item uses the document no longer has.
   */
  _enricherSetsUses(): boolean {
    const override = this.enricher?.override;
    return Boolean(override) && (foundry.utils.hasProperty(override!, "uses")
      || foundry.utils.hasProperty(override!, "data.system.uses"));
  }

  _generateLimitedUse() {
    if (!("uses" in this.data.system)) return;
    const rawLimitedUse = "limitedUse" in this.ddbDefinition ? this.ddbDefinition.limitedUse : null;
    const limitedUse: TDDBLimitedUses | null = Array.isArray(rawLimitedUse)
      ? (rawLimitedUse[0] ?? null)
      : rawLimitedUse ?? null;

    const uses: I5eSystemLimitedUses | null = DDBDataUtils.getLimitedUses({
      // getLimitedUses handles null data (description/scaleValue only paths)
      data: limitedUse as TDDBLimitedUses,
      description: this.ddbDefinition.description ?? "",
      scaleValue: this.useUsesScaleValueLink && this.scaleValueUsesLink ? this.scaleValueUsesLink : null,
    });

    if (uses) {
      this._generatedUses = uses;
      this.data.system.uses = uses;
    } else if (this.enricher?.activityNameMatchFeature) {
      this.data.system.uses = foundry.utils.deepClone(this.enricher.activityNameMatchFeature.system.uses);
    } else if (this.enricher?.defaultActionFeatures && Object.keys(this.enricher.defaultActionFeatures).length > 0) {
      const features = Object.values(this.enricher.defaultActionFeatures).flat();
      const featureMatch = features.find((feature) => feature.system.uses.max && feature.system.uses.max !== "");
      if (featureMatch) {
        this.data.system.uses = foundry.utils.deepClone(featureMatch.system.uses);
      }
    }

    if (this.parseDescriptionLimits && !this.data.system.uses?.max && !this._enricherSetsUses()) {
      const descriptionUses = DDBDataUtils.getDescriptionLimitedUses(this.ddbDefinition.description ?? "")
        ?? DDBDataUtils.getDescriptionLimitedUses(this.limitParentDescription);
      if (descriptionUses) {
        this.data.system.uses = descriptionUses;
        this.usesFromDescription = true;
      }
    }
  }

  // weapons still have range
  _generateRange() {
    if (this.documentType !== "weapon") return;
    if (!("range" in this.data.system)) return;
    const actionRange: IDDBActionRange = foundry.utils.getProperty(this.ddbDefinition, "range") as IDDBActionRange;
    if (actionRange && actionRange.aoeType && actionRange.aoeSize) {
      this.data.system.range = { value: null, units: "self", long: null };
      if (!("target" in this.data.system)) return;
      this.data.system.target = {
        value: actionRange.aoeSize,
        type: DICTIONARY.actions.aoeType.find((type) => type.id === actionRange.aoeType)?.value,
        units: "ft",
        reach: null,
      };
    } else if (actionRange && actionRange.range) {
      this.data.system.range = {
        value: actionRange.range,
        units: "ft",
        long: actionRange.longRange ?? null,
        reach: null,
      };
    } else {
      this.data.system.range = { value: 5, units: "ft", long: null };
    }
  }

  isMartialArtist(klass: IDDBClass | null = null) {
    if (klass) {
      return klass.classFeatures.some((feature) => feature.definition.name === "Martial Arts");
    } else {
      return this.ddbData.character.classes.some((k) =>
        k.classFeatures.some((feature) => feature.definition.name === "Martial Arts"),
      );
    }
  }

  getDamageType() {
    return this.ddbDefinition.damageTypeId
      ? (DICTIONARY.actions.damageType.find((type) => type.id === this.ddbDefinition.damageTypeId)?.name ?? null)
      : null;
  }

  getDamageDie(): IDDBDamageDice | undefined {
    return this.ddbDefinition.dice ?? this.ddbDefinition.die ?? undefined;
  }

  getDamage(bonuses: string[] = []): I5eDamagePart {
    const damageType = this.getDamageType();
    const damageTypes = damageType ? [damageType] : [];
    if (this.originalName === "Unarmed Strike"
      && DDBDataUtils.hasSpeciesTrait({ ddbData: this.ddbData, traitName: "Feral Pounce" })) {
      damageTypes.push("slashing");
    }
    const damage: I5eDamagePart = {
      number: null,
      denomination: null,
      bonus: "",
      types: damageTypes,
      custom: {
        enabled: false,
        formula: "",
      },
      scaling: {
        mode: "whole",
        number: null,
        formula: "",
      },
    };
    const die = this.getDamageDie();
    const fixedBonus = die?.fixedValue
      ? (this.ddbDefinition.snippet ?? this.ddbDefinition.description ?? "").includes("{{proficiency#signed}}")
        ? " + @prof"
        : ` + ${die.fixedValue}`
      : "";

    const bonusString = bonuses.join(" ");

    // A number scale is either the action's dice count (Unbound Storm's 2/3/4 d4) or an unrelated
    // count (maneuvers known, an aura's range); it never replaces the action's dice outright.
    const numberScale = this.useScaleValueLink && !this.scaleValueIsDice && Boolean(die?.diceString);
    const diceCountScale = numberScale
      && die?.diceValue != null
      && this.scaleValueCurrent != null
      && Number(die?.diceCount) === this.scaleValueCurrent;
    if (diceCountScale) {
      SystemHelpers.parseBasicDamageFormula(damage, `(${this.scaleValueLink})d${die?.diceValue}${bonusString}${fixedBonus}`);
    } else if (this.useScaleValueLink && !numberScale) {
      SystemHelpers.parseBasicDamageFormula(damage, `${this.scaleValueLink}${bonusString}${fixedBonus}`);
    } else if (die?.diceString) {
      const profBonus = CONFIG.DDB.levelProficiencyBonuses.find(
        (b) => b.level === this.ddbData.character.classes.reduce((p, c) => p + c.level, 0),
      )?.bonus;
      const replaceProf
        = this.ddbDefinition.snippet?.includes("{{proficiency#signed}}")
        && Number.parseInt(String(die.fixedValue)) === Number.parseInt(String(profBonus));
      const diceString = replaceProf ? die.diceString.replace(`+ ${profBonus}`, "") : die.diceString;
      const mods = replaceProf ? `${bonusString} + @prof` : bonusString;
      const damageString = utils.parseDiceString(diceString, mods).diceString;
      SystemHelpers.parseBasicDamageFormula(damage, damageString);
    } else if (die && fixedBonus) {
      SystemHelpers.parseBasicDamageFormula(damage, fixedBonus + bonusString);
    }

    return damage;
  }

  _generateDamage() {
    if (this.documentType !== "weapon") return;
    const damage = this.getDamage();
    if (!damage) return;
    if (!("damage" in this.data.system)) return;
    this.data.system.damage = {
      base: damage,
    };
  }

  getMartialArtsDamage(bonuses: string[] = []): I5eDamagePart {
    const damageType = this.getDamageType();
    const damageTypes = damageType ? [damageType] : [];
    if (this.originalName === "Unarmed Strike"
      && DDBDataUtils.hasSpeciesTrait({ ddbData: this.ddbData, traitName: "Feral Pounce" })) {
      damageTypes.push("slashing");
    }
    const actionDie = this.getDamageDie();
    const bonusString = bonuses.join(" ");

    const damage: I5eDamagePart = {
      number: null,
      denomination: null,
      bonus: "",
      types: damageTypes,
      custom: {
        enabled: false,
        formula: "",
      },
      scaling: {
        mode: "whole",
        number: null,
        formula: "",
      },
    };

    // are we dealing with martial artist (rather than just the feature being martial arts)
    if (this.isMartialArtist()) {
      const dies = this.ddbData.character.classes
        .filter((klass) => this.isMartialArtist(klass))
        .map((klass) => {
          const feature = klass.classFeatures.find((feature) => feature.definition.name === "Martial Arts");
          const levelScaleDie = feature?.levelScale?.dice ?? feature?.levelScale?.die ?? undefined;

          if (feature && levelScaleDie?.diceString) {
            const scaleValueLink = DDBDataUtils.getScaleValueLink(this.ddbData, feature.definition);
            const scaleString
              = scaleValueLink && scaleValueLink !== "{{scalevalue-unknown}}" ? scaleValueLink : levelScaleDie.diceString;
            // Number() preserves the loose comparison semantics for null/undefined dice values
            if (actionDie && Number(actionDie.diceValue) > Number(levelScaleDie.diceValue)) {
              return actionDie.diceString;
            }
            return scaleString;
          } else if (actionDie !== null && actionDie !== undefined) {
            // On some races bite is considered a martial art, damage
            // is different and on the action itself
            return actionDie.diceString;
          } else {
            return "1";
          }
        });
      const die = dies.length > 0 ? dies[0] : "";

      const damageString = die.includes("@")
        ? `${die}${bonusString} + @mod`
        : utils.parseDiceString(die, `${bonusString} + @mod`).diceString;

      // set the weapon damage
      SystemHelpers.parseBasicDamageFormula(damage, damageString);

      const empowered = this.hasClassFeature({ featureName: "Empowered Strikes", className: "Monk" });
      // handle 2024 empowered strike adding force damage to unarmed strikes
      if (this.is2024 && this.originalName === "Unarmed Strike" && empowered) {
        damage.types?.push("force");
      }
    } else if (actionDie !== null && actionDie !== undefined) {
      // The Lizardfolk jaws have a different base damage, its' detailed in
      // dice so lets capture that for actions if it exists
      const damageString = utils.parseDiceString(actionDie.diceString, `${bonusString} + @mod`).diceString;
      SystemHelpers.parseBasicDamageFormula(damage, damageString);
    } else {
      // default to basics
      SystemHelpers.parseBasicDamageFormula(damage, `1${bonusString} + @mod`);
    }

    return damage;
  }

  _generateResourceFlags() {
    const linkItems = game.modules.get("link-item-resource-5e")?.active;
    const resourceType = foundry.utils.getProperty(this.rawCharacter, "flags.ddbimporter.resources.type");
    const resources = this.rawCharacter.system.resources;
    if (!resources) return;
    if (resourceType !== "disable" && linkItems) {
      const hasResourceLink = foundry.utils.getProperty(this.data.flags, "link-item-resource-5e.resource-link");
      Object.keys(resources).forEach((resource) => {
        const detail = foundry.utils.getProperty(resources, resource) as I5ePCResource;
        if (this.ddbDefinition.name === detail.label) {
          foundry.utils.setProperty(this.data.flags, "link-item-resource-5e.resource-link", resource);
          (resources as Record<string, any>)[resource] = { value: 0, max: 0, sr: false, lr: false, label: "" };
        } else if (hasResourceLink === resource) {
          foundry.utils.setProperty(this.data.flags, "link-item-resource-5e.resource-link", undefined);
        }
      });
    }
  }

  getActionAttackAbility(): T5eActivityAttackAbility {
    return "";
  }

  _filterModForChoice(mod: IModifiersMod, choice: IDDBChoiceResult | undefined, type: IActionTypes): boolean {
    if (mod.componentId === this.ddbDefinition?.id && mod.componentTypeId === this.ddbDefinition?.entityTypeId) {
      return true;
    }
    const typeOptions = this.ddbData.character.options[type];
    if (choice && typeOptions && typeOptions.length > 0) {
      // if it is a choice option, try and see if the mod matches
      const choiceMatch = typeOptions.some(
        (option) =>
          // id match
          choice.componentId == option.componentId // the choice id matches the option componentID
          && option.definition.id == mod.componentId // option id and mod id match
          && (choice.componentTypeId == option.componentTypeId // either the choice componenttype and optiontype match or
            || choice.componentTypeId == option.definition.entityTypeId) // the choice componentID matches the option definition entitytypeid
          && option.definition.entityTypeId == mod.componentTypeId // mod componentId matches option entity type id
          && String(choice.id) == String(mod.componentId), // choice id and mod id match
      );
      // console.log(`choiceMatch ${choiceMatch}`);
      if (choiceMatch) return true;
    } else if (choice) {
      // && choice.parentChoiceId
      const choiceIdSplit = choice.choiceId?.split("-").pop();
      if (choiceIdSplit && mod.id == choiceIdSplit) return true;
    }

    if (mod.componentId === this.ddbDefinition.id) {
      if (type === "class") {
        // logger.log("Class check - feature effect parsing");
        const classFeatureMatch = this.ddbData.character.classes.some((klass) =>
          klass.classFeatures.some(
            (f) => f.definition.entityTypeId == mod.componentTypeId && f.definition.id == this.ddbDefinition.id,
          ),
        );
        if (classFeatureMatch) return true;
      } else if (type === "feat") {
        const featMatch = this.ddbData.character.feats.some(
          (f) => f.definition.entityTypeId == mod.componentTypeId && f.definition.id == this.ddbDefinition.id,
        );
        if (featMatch) return true;
      } else if (type === "race") {
        const traitMatch = this.ddbData.character.race.racialTraits.some(
          (t) =>
            t.definition.entityTypeId == mod.componentTypeId
            && t.definition.id == mod.componentId
            && t.definition.id == this.ddbDefinition.id,
        );
        if (traitMatch) return true;
      }
    }
    return false;
  }

  /**
   * Whether this feature's choice options are folded into the parent instead of being built as
   * child documents. The one predicate shared by DDBChoiceFeature.buildChoiceFeatures, the
   * description-secret logic and the suppressed-choice modifier ownership below; DDBFeature adds
   * the single-toggle case on top.
   */
  get suppressesChoiceBuild(): boolean {
    return DICTIONARY.parsing.choiceFeatures.NO_CHOICE_BUILD.includes(this.originalName)
      || (this.enricher?.noChoiceBuild ?? false);
  }

  /**
   * Effect-owned modifiers granted by the child options of a feature whose children are never
   * built. Those options have no document of their own, and ordinary ownership rejects their
   * modifiers on the parent because the component ids differ, so the bonus would otherwise land nowhere.
   * Deliberately narrow: only the subtypes in SUPPRESSED_CHOICE_EFFECT_MODIFIERS, only unrestricted modifiers, and only
   * options whose parent is this feature. Many suppressed parents have custom parsing or
   * enrichers, so a wholesale merge would double their automation; an enricher that automates its
   * own options opts out with noSuppressedChoiceModifiers.
   */
  _suppressedChoiceModifiers(modifiers: IModifiersMod[], type: IActionTypes, owned: IModifiersMod[]): IModifiersMod[] {
    if (!this.suppressesChoiceBuild) return [];
    if (this.enricher?.noSuppressedChoiceModifiers) return [];
    const options = this.ddbData.character.options[type] ?? [];
    return modifiers.filter((mod) =>
      DDBFeatureMixin.SUPPRESSED_CHOICE_EFFECT_MODIFIERS.some((m) => m.type === mod.type && m.subType === mod.subType)
      && (mod.restriction === "" || mod.restriction === null)
      && !owned.includes(mod)
      && options.some((option) =>
        option.componentId == this.ddbDefinition.id
        && option.componentTypeId == this.ddbDefinition.entityTypeId
        && option.definition.id == mod.componentId
        && option.definition.entityTypeId == mod.componentTypeId,
      ),
    );
  }

  _getFeatModifierItem(choice: IDDBChoiceResult | undefined, type: IActionTypes) {
    if ("grantedModifiers" in this.ddbDefinition && this.ddbDefinition.grantedModifiers) return this.ddbDefinition;
    const modifierItem = foundry.utils.duplicate(this.ddbDefinition) as any;
    const modifiers = [
      DDBModifiers.getChosenClassModifiers(this.ddbData, { includeExcludedEffects: true, effectOnly: true }),
      DDBModifiers.getModifiers(this.ddbData, "race", true, true),
      DDBModifiers.getModifiers(this.ddbData, "background", true, true),
      DDBModifiers.getModifiers(this.ddbData, "feat", true, true),
    ].flat();

    if (!modifierItem.definition) modifierItem.definition = {};
    modifierItem.definition.grantedModifiers = modifiers.filter((mod) => this._filterModForChoice(mod, choice, type));
    if (!choice) {
      modifierItem.definition.grantedModifiers.push(
        ...this._suppressedChoiceModifiers(modifiers, type, modifierItem.definition.grantedModifiers),
      );
    }

    if (type === "race") {
      // we add choice modifiers back in for senses that are granted as part of a choice feature,
      // such as for the Faerie 2024, and for the speed a lineage sets (Wood Elf), which the
      // lineage document carries as the official one does
      const lineageOption = Boolean(choice) && SpeciesLineage.isChoiceTrait(this.ddbDefinition.name, this.ddbCharacter?._ddbRace);
      const mods = DDBModifiers.getModifiers(this.ddbData, "race", true, false)
        .filter((mod) =>
          (["sense", "set-base"].includes(mod.type)
            || (lineageOption && mod.type === "set" && (mod.subType ?? "").startsWith("innate-speed-")))
          && DDBModifiers.isChoiceOptionModifier(this.ddbData, mod)
          && this._filterModForChoice(mod, choice, type),
        );
      modifierItem.definition.grantedModifiers.push(...mods);
    }

    return modifierItem;
  }

  async _addEffects(choice: IDDBChoiceResult | undefined, type: IActionTypes) {
    // can we apply any auto-generated effects to this feature
    const compendiumItem = this.rawCharacter.flags?.ddbimporter?.compendium ?? false;
    const modifierItem = this._getFeatModifierItem(choice, type);
    this.data = Effects.EffectGenerator.generateEffects({
      ddb: this.ddbData,
      character: this.rawCharacter,
      ddbItem: modifierItem,
      document: this.data,
      isCompendiumItem: compendiumItem,
      type: "feat",
      description: this.snippet !== "" ? this.snippet : this.description,
      replacedChangeKeys: Effects.EffectGenerator.enricherReplacedKeys(this.enricher.effects),
    }) as typeof this.data;

    if (this.enricher.clearAutoEffects) this._clearAutoEffects();
    const effects = await this.enricher.createEffects();
    this.data.effects ??= [];
    this.data.effects.push(...effects);
    this.enricher.createDefaultEffects();
    this._activityEffectLinking();
    this._activityBehaviorNaming();
    this._activityDisplayDefaults();
  }

  _addCustomValues() {
    if (this.data.type === "background") return;
    DDBDataUtils.addCustomValues(this.ddbData, this.data);
  }


  static getFeatureSubtype(name: string, type: string, includePartial = true, categories: IDDBEntityCategory[] | null = null) {
    if (type === "class") {
      if (name === "Ki") return "ki";
      // many ki abilities do not start with ki
      else if (name === "Channel Divinity") return "channelDivinity";
      else if (name === "Artificer Infusion") return "artificerInfusion";
      else if (name === "Invocation") return "eldritchInvocation";
      else if (name === "Fighting Style") return "fightingStyle";
      else if (name === "Additional Fighting Style") return "fightingStyle";
      else if (name === "Maneuver") return "maneuver";
      else if (name === "Maneuver Options") return "maneuver";
      else if (name === "Battle Master Maneuver") return "maneuver";
      else if (name === "Metamagic") return "metamagic";
      else if (name.startsWith("Pact of the")) return "pact";
      else if (name.startsWith("Pact Boon")) return "pact";
      else if (name === "Rune Carver") return "rune";
      else if (name === "Psionic Power") return "psionicPower";
      else if (name === "Hunter's Prey") return "huntersPrey";
      else if (name === "Defensive Tactics") return "defensiveTactic";
      else if (name === "Superior Hunter's Defense") return "superiorHuntersDefense";
      else if (name === "Arcane Shot Options") return "arcaneShot";
      else if (name === "Elemental Disciplines") return "elementalDiscipline";
      else if (name === "Eldritch Invocations") return "eldritchInvocation";

      if (includePartial) {
        if (name.startsWith("Ki:")) return "ki";
        // many ki abilities do not start with ki
        else if (name.startsWith("Channel Divinity")) return "channelDivinity";
        else if (name.startsWith("Artificer Infusion:")) return "artificerInfusion";
        else if (name.startsWith("Invocation:")) return "eldritchInvocation";
        else if (name.startsWith("Fighting Style:")) return "fightingStyle";
        else if (name.startsWith("Additional Fighting Style:")) return "fightingStyle";
        else if (name.startsWith("Maneuver:")) return "maneuver";
        else if (name.startsWith("Maneuvers:")) return "maneuver";
        else if (name.startsWith("Maneuver Options:")) return "maneuver";
        else if (name.startsWith("Battle Master Maneuver:")) return "maneuver";
        else if (["Metamagic:", "Metamagic - "].some((s) => name.startsWith(s))) return "metamagic";
        else if (name.startsWith("Pact of the")) return "pact";
        else if (name.startsWith("Rune Carver:")) return "rune";
        else if (name.startsWith("Psionic Power")) return "psionicPower";
        else if (name.startsWith("Hunter's Prey:")) return "huntersPrey";
        else if (name.startsWith("Defensive Tactics:")) return "defensiveTactic";
        else if (name.startsWith("Superior Hunter's Defense:")) return "superiorHuntersDefense";
        else if (name.startsWith("Arcane Shot Options:")) return "arcaneShot";
        else if (name.startsWith("Elemental Disciplines:")) return "elementalDiscipline";
        else if (name.startsWith("Eldritch Invocations:")) return "eldritchInvocation";
      }
    } else if (type === "feat" && categories) {
      if (categories.some((c) => c.tagName === "Origin")) return "origin";
      else if (categories.some((c) => c.tagName === "Fighting Style")) return "fightingStyle";
      else if (categories.some((c) => c.tagName === "Epic Boon")) return "epicBoon";
      else if (categories.some((c) => c.tagName === "Dragonmark")) return "dragonmark";
      else if (categories.some((c) => c.tagName === "Dark Gift")) return "darkGift";
      else if (categories.some((c) => c.tagName === "General")) return "general";
      else if (categories.some((c) => c.tagName === "Kindred")) return "kindred";
      else if (name.startsWith("Mark of ")) return "dragonmark";
      else if (name.startsWith("Greater Mark of ")) return "dragonmark";
      else if (name.includes("Dragonmark") || name.includes("Greater Aberrant Mark")) return "dragonmark";
      logger.debug(`Unknown feat category for ${name}, defaulting to general`, {
        this: this,
        categories,
        name,
        type,
      });
      return "general";
    }
    return null;
  }


  _generateSystemSubType() {
    const categories = "categories" in this.ddbDefinition && this.ddbDefinition.categories ? this.ddbDefinition.categories : null;
    const subType = DDBFeatureMixin.getFeatureSubtype(this.data.name, this.type, true, categories)
      ?? (this.isLineageTrait ? "lineage" : null);
    if (subType) {
      foundry.utils.setProperty(this.data, "system.type.subtype", subType);
      foundry.utils.setProperty(this.data, "flags.ddbimporter.subType", subType);
    }
  }

  /**
   * A species trait that picks the species' variant, or one of its options: a choice option is
   * built from a copy of its parent's DDB definition, so the parent name decides both. A lineage
   * trait that carries its own choice (Elven Lineage) is not a lineage itself, as in dnd5e's species
   * content: only its options are. Only on dnd5e 6.1+, which adds the `lineage` species feature
   * subtype.
   */
  get isLineageTrait(): boolean {
    if (!["race", "trait"].includes(this.type as string)) return false;
    if (!SystemHelpers.dnd5eSupports("lineageSubtype")) return false;
    const name = utils.nameString(`${this.ddbDefinition?.name ?? ""}`).split("(")[0].trim();
    if (SpeciesLineage.isChoiceTrait(name, this.ddbCharacter?._ddbRace)) return Boolean(this._currentChoice);
    return DICTIONARY.parsing.speciesLineageTraits.includes(name);
  }

  _generateWeaponType() {
    if (this.documentType !== "weapon") return;
    if (!("type" in this.data.system)) return;
    const attackSubType = "attackSubtype" in this.ddbDefinition && this.ddbDefinition.attackSubtype
      ? this.ddbDefinition.attackSubtype
      : null;

    const attackTypeRange = "attackTypeRange" in this.ddbDefinition && this.ddbDefinition.attackTypeRange
      ? this.ddbDefinition.attackTypeRange
      : null;

    const entry: TWeaponType | undefined = this.naturalWeapon
      ? "natural"
      : DICTIONARY.actions.attackTypes.find((type) => type.attackSubtype === attackSubType)?.value as TWeaponType;
    const range = DICTIONARY.weapon.weaponRange.find((type) => type.attackType === attackTypeRange);
    this.data.system.type.value = entry ? entry : range ? `simple${range.value}` as TWeaponType : "simpleM";
  }

  _generateSystemType() {
    if (this.documentType === "weapon") {
      this._generateWeaponType();
    } else {
      foundry.utils.setProperty(this.data, "system.type.value", this.type);
    }
  }

  /** The spell this feature summons the creatures of, see SPELL_COMPANION_FEATURES_2024. */
  get companionSpell(): ISpellCompanionFeature | null {
    if (this.is2014) return null;
    return DICTIONARY.companions.SPELL_COMPANION_FEATURES_2024[this.originalName] ?? null;
  }

  /**
   * The character's own copy of the companion spell, whose stat block the feature's companions are
   * built from. The muncher finds it too: the mule character carries the subclass's spells. Null
   * when the character does not have the spell.
   */
  get companionSpellDefinition(): IDDBSpellDefinition | null {
    const name = this.companionSpell?.spell;
    if (!name) return null;
    const character = this.ddbData?.character;
    const entries: IDDBSpellEntry[] = [
      ...Object.values(character?.spells ?? {}).flatMap((list) => (Array.isArray(list) ? list : [])),
      ...(character?.classSpells ?? []).flatMap((klass) => [
        ...(klass.spells ?? []),
        ...(klass.alwaysPreparedSpells ?? []),
        ...(klass.alwaysKnownSpells ?? []),
      ]),
    ];
    return entries.find((entry) => entry?.definition?.name === name)?.definition ?? null;
  }

  _isCompanionFeature(): boolean {
    if (this.companionSpell) return true;
    return (
      DICTIONARY.companions.COMPANION_FEATURES.includes(this.originalName)
      // only run this on class features
      && this.ddbData.character.classes.some((k) => k.classFeatures.some((f) => utils.nameString(f.definition.name) == this.originalName))
    );
  }

  /**
   * Bonuses parsed from a spell's stat block read the spell's level as `@item.level`, which is 0 on
   * a feature (the PHB's own Create Thrall gives its thrall 10 * (0 - 4) Hit Points this way). They
   * read the slot level the feature spends instead, from SPELL_COMPANION_FEATURES_2024.
   */
  _rebaseSpellCompanionBonuses(activityId: string) {
    const level = this.companionSpell?.level;
    if (!level || !("activities" in this.data.system)) return;
    const summon = this.data.system.activities[activityId] as I5eSummonActivity | undefined;
    if (!summon?.bonuses) return;
    const bonuses = summon.bonuses as Record<string, string>;
    for (const [key, value] of Object.entries(bonuses)) {
      if (typeof value === "string") bonuses[key] = value.replaceAll("@item.level", `(${level})`);
    }
  }

  _isCompanionFeatureOption(): boolean {
    const description = this.ddbDefinition.description ?? "";
    for (const [parentFeature, childNames] of Object.entries(DICTIONARY.companions.COMPANION_OPTIONS)) {
      for (const childName of childNames) {
        // another class can print a feature under the parent's name with unrelated options (Grim
        // Hollow's Path of the Primal Spirit "Primal Companion" offers Primal Guardian / Striker),
        // so the parent counts only when its text names the companion form
        const isParent = this.originalName === parentFeature && description.includes(childName);
        if (isParent || this.originalName === `${parentFeature}: ${childName}`) {
          this.companionFeatureOption = {
            parentFeature,
            childName,
          };
          return true;
        }
      }
    }
    return foundry.utils.hasProperty(this, "companionFeatureOption.childName");
  }

  _getFullSummonsDescription(): string | null {
    if (this.isCompanionFeatureOption) {
      const ddbOption = this.ddbData.character.options.class?.find(
        (o) => o.definition.name == this.companionFeatureOption.childName,
      );
      if (!ddbOption) return null;
      return ddbOption.definition.description;
    } else {
      return this.ddbDefinition.description;
    }
  }

  isForceResourceLinked(): boolean {
    for (const linkedFeatures of Object.values(DICTIONARY.CONSUMPTION_LINKS)) {
      if (linkedFeatures.some((child) => this.originalName.startsWith(child))) {
        return true;
      }
    }
    return false;
  }

  targetsCreature(): RegExpMatchArray | null {
    const description = this.ddbDefinition.description ?? this.ddbDefinition.snippet ?? "";
    const creature
      = /You touch (?:a|one) (?:willing |living )?creature|affecting one creature|creature you touch|a creature you|creature( that)? you can see|interrupt a creature|would strike a creature|creature of your choice|creature or object within range|cause a creature|creature must be within range|a creature in range|each creature within/gi;
    const creaturesRange
      = /(humanoid|monster|creature|target|beast)(s)? (or loose object )?(of your choice )?(that )?(you can see )?within range/gi;
    const targets = /attack against the target|at a target in range/gi;
    return description.match(creature) || description.match(creaturesRange) || description.match(targets);
  }

  /** @override */

  override _getActivitiesType(): IDDBActivityType | "roll" | null {
    if (this.isSummons) return "summon";
    // lets see if we have a save stat for things like Dragon born Breath Weapon
    if (("saveStatId" in this.ddbDefinition && typeof this.ddbDefinition.saveStatId === "number")
      || this._descriptionSave) return "save";
    if ("actionType" in this.ddbDefinition && this.ddbDefinition.actionType === 1) return "attack"; // attack action (3 is general)
    if ("actionType" in this.ddbDefinition && this.ddbDefinition.actionType === 2 && "abilityModifierStatId" in this.ddbDefinition && this.ddbDefinition.abilityModifierStatId) return "attack"; // spell action
    if ("rangeId" in this.ddbDefinition && this.ddbDefinition.rangeId === 1) return "attack";
    if ("rangeId" in this.ddbDefinition && this.ddbDefinition.rangeId === 2) return "attack";
    if (this.isAction && this.getDamageDie()) {
      if (this.getDamageType()) return "damage";
      else return "roll";
    }
    if ("uses" in this.data.system && this.data.system.uses?.max && this.data.system.uses.max !== "0") return "utility";
    if ((this.data.effects?.length ?? 0) > 0 || (this.enricher.effects?.length ?? 0) > 0) return "utility";
    if (DDBFeatureMixin.UTILITY_FEATURES.some((f) => this.originalName.startsWith(f))) return "utility";
    if (this.isForceResourceLinked()) return "utility";
    if (this.getParsedActionType()) return "utility";
    if (this.isAction) return "utility";
    return null;
  }

  /** @override */
  override async _generateActivity(
    { hintsOnly = false, statusEffects = true, name = null, nameIdPostfix = null, typeOverride = null }: {
      hintsOnly?: boolean;
      statusEffects?: boolean;
      name?: string | null;
      nameIdPostfix?: string | null;
      typeOverride?: IDDBActivityType | "roll" | null;
    } = {},
    optionsOverride = {},
  ) {
    if (this.enricher.activity?.type === "none") {
      await this.enricher.customFunction({
        // ICustomFunctionOptions types name as string, but enrichers handle null
        name: name as string,
      });
      return undefined;
    }

    // an enricher that builds its own condition effects can drop the one read from the text
    if (statusEffects && !this.enricher.clearAutoStatusEffect) {
      const statusEffect = Effects.AutoEffects.getStatusEffect({
        ddbDefinition: this.ddbDefinition,
        foundryItem: this.data,
      });
      if (statusEffect) {
        this.data.effects ??= [];
        this.data.effects.push(statusEffect);
      }
    }

    // Features are built hints-only, so a bare `type` getter on the enricher is enough to
    // request an activity; without it the type would never be consulted and the enricher
    // would silently drop the DDB action the Generic fallback would have matched.
    if (hintsOnly && !this.enricher.activity && !this.enricher.type) {
      await this.enricher.customFunction({
        name: name as string,
      });
      return undefined;
    }

    const activity = await super._generateActivity(
      {
        hintsOnly,
        name,
        nameIdPostfix,
        typeOverride: typeOverride ?? this.enricher.type ?? this.enricher.activity?.type ?? this.activityType,
      },
      optionsOverride,
    );

    await this.enricher.customFunction({
      name: name as string,
      activity: activity && "activities" in this.data.system ? this.data.system.activities[activity] : undefined,
    });

    if (!activity) return undefined;

    const activityData = foundry.utils.getProperty(this.data, `system.activities.${activity}`) as I5eActivity | undefined;
    if (activityData?.type === "summon") {
      if (this.isCompanionFeature2014 || this.isCompanionFeature2024) {
        await this.ddbCompanionFactory.addCompanionsToDocuments([], activityData, this.enricher.activity ?? undefined);
        this._rebaseSpellCompanionBonuses(activity);
      } else if (this.isCRSummonFeature2024 || this.isCRSummonFeature2014) {
        await this.ddbCompanionFactory.addCRSummoning(activityData);
      }
    }

    logger.verbose("Generated Activity", {
      activity: foundry.utils.deepClone(activity),
      this: this,
    });
    return activity;
  }


  build(_choice?: unknown): boolean | Promise<boolean | void> {
    // override this feature
    return false;
  }

  static async finalFixes(feature: T5eFeatureMixinDataTypes, notifier: ((note: any, { nameField, monsterNote, isError, message }?: NotifierV1Props) => void) | null = null) {
    const description = feature.system.description;
    if (!description) {
      logger.warn(`No description found for feature ${feature.name} during final fixes`, { feature });
      return;
    }
    const tableDescription = await DDBTable.generateTable({
      parentName: feature.name,
      html: description.value,
      updateExisting: true,
      type: feature.type,
      sourceBook: feature.system.source?.book,
      notifier,
    });
    description.value = tableDescription;
    DDBFeatureMixin.dropCoveredStatusEffects(feature);
  }

  /**
   * Each activity build adds the condition a feature's text names as a "Status: X" effect (getStatusEffect). When
   * an enricher, or a DDB action merged into the feature, already describes that condition, the text copy applied it
   * twice and was linked to activities that apply nothing (Trip Attack's damage roll knocked the target prone without
   * its save, a "restore use" utility blinded its target). The copy goes when another effect the feature applies
   * carries all of its statuses. Its links go with it, unless no activity links the covering effect: that one was left
   * unlinked (Grandfather Paradox's Stunned), so the activities that applied the copy apply it instead.
   */
  static dropCoveredStatusEffects(feature: T5eFeatureMixinDataTypes) {
    const effects = feature.effects ?? [];
    const activities = "activities" in feature.system ? Object.values(feature.system.activities ?? {}) : [];
    // enricher effects can still be without an id here; one that has none is linked nowhere yet
    const isLinked = (id: string | null | undefined) => Boolean(id)
      && activities.some((activity) => (activity.effects ?? []).some((link) => link._id === id));
    // dropped effect id => the unlinked covering effect its links move to, or null when they just go
    const dropped = new Map<string, string | null>();
    // a text effect still without an id is linked nowhere, so it can just go
    const droppedUnlinked = new Set<typeof effects[number]>();
    for (const effect of effects) {
      const statuses = [...(effect.statuses ?? [])];
      if (statuses.length === 0 || !Effects.AutoEffects.isTextStatusEffect(effect)) continue;
      const covering = effects.filter((other) => other !== effect
        && !other.transfer
        && !Effects.AutoEffects.isTextStatusEffect(other)
        && statuses.every((status) => [...(other.statuses ?? [])].includes(status)));
      if (covering.length === 0) continue;
      if (!effect._id) {
        droppedUnlinked.add(effect);
      } else if (covering.some((other) => isLinked(other._id))) {
        dropped.set(effect._id, null);
      } else {
        const id = covering[0]._id || foundry.utils.randomID();
        covering[0]._id = id;
        dropped.set(effect._id, id);
      }
    }
    if (dropped.size === 0 && droppedUnlinked.size === 0) return;

    feature.effects = effects.filter((effect) => !droppedUnlinked.has(effect)
      && (!effect._id || !dropped.has(effect._id)));
    for (const activity of activities) {
      if (!activity.effects) continue;
      const links: typeof activity.effects = [];
      for (const link of activity.effects) {
        if (!link._id || !dropped.has(link._id)) {
          links.push(link);
          continue;
        }
        const replacement = dropped.get(link._id);
        if (replacement && !activity.effects.some((other) => other._id === replacement)) {
          links.push({ ...link, _id: replacement });
        }
      }
      activity.effects = links;
    }
  }

  async _generateSummons() {
    if (this.enricher.generateSummons && this.enricher.summonsFunction) {
      const summons = await this.enricher.summonsFunction({
        ddbParser: this,
        document: this.data,
        raw: this.ddbDefinition.description,
        text: this.data.system.description ?? { value: "", chat: "" },
      });

      await DDBSummonsManager.addGeneratedSummons(summons);
    }
  }

  createCompanionFactory() {
    const createOrUpdate
      = this.isMuncher
      || utils.getSetting<boolean>("character-update-policy-create-companions")
      || (this.ddbCharacter?.enableCompanions ?? false);
    const description = this.companionSpellDefinition?.description ?? this.ddbDefinition.description;
    this.ddbCompanionFactory = new DDBCompanionFactory(description, {
      type: "features",
      originDocument: this.data,
      is2014: this.is2014,
      notifier: this.notifier,
      folderHint: foundry.utils.getProperty(this.data, "flags.ddbimporter.summons.folder") as string,
      createCompanions: createOrUpdate,
      updateCompanions: createOrUpdate,
    });
  }

  async _generateCompanions() {
    if (!this.isSummons) return;
    // console.warn(`Parsing Companion for ${this.data.name}`, {
    //   this: this,
    //   dataCLone: deepClone(this.data),
    //   ddbDef: `${this.ddbDefinition.description}`,
    // });
    if (!this.ddbCompanionFactory) this.createCompanionFactory();
    await this.ddbCompanionFactory.parse();

    // always update compendium imports, but respect player import disable
    await this.ddbCompanionFactory.updateOrCreateCompanions();

    // some builds write the description before this and some after; _generateDescription
    // covers the later ones
    await this.ddbCompanionFactory.prepareStatBlockEmbeds();
    if (this.data.system.description?.value) {
      this.data.system.description.value = this.ddbCompanionFactory.rewriteStatBlocks(this.data.system.description.value);
    }

    logger.debug(`parsed companions for ${this.data.name}`, {
      factory: this.ddbCompanionFactory,
      parsed: this.ddbCompanionFactory.companions,
    });
  }

  /**
   * An enricher override lands after the activities are built, so an activity
   * that skipped its consumption target only for want of uses (see
   * DDBFeatureActivity._generateConsumption) never gets one, even though the
   * document ends up with uses. Re-run just that decision now the final uses are
   * known, so a feature whose uses come from an enricher behaves like one whose
   * uses came from the DDB payload.
   */
  _reconcileDeferredConsumption() {
    if (this._activitiesAwaitingUses.size === 0) return;
    if (!("uses" in this.data.system) || !("activities" in this.data.system)) return;

    const max = this.data.system.uses?.max;
    if (!max || max === "" || max === "0") return;

    const type = this.usesOnActivity ? "activityUses" : "itemUses";
    for (const activityId of this._activitiesAwaitingUses) {
      const activity = this.data.system.activities[activityId];
      if (!activity) continue;
      const targets = activity.consumption?.targets ?? [];
      // an enricher that filled the targets in itself needs no help
      if (targets.length > 0) continue;
      targets.push({
        type,
        target: "",
        value: 1,
        scaling: {
          mode: "",
          formula: "",
        },
      });
      foundry.utils.setProperty(activity, "consumption.targets", targets);
      logger.debug(`Added deferred ${type} consumption to "${activity.name ?? activityId}" on ${this.name}`);
    }
  }

  /**
   * "...until you finish a Long Rest unless you expend a spell slot": a forward activity runs the
   * feature's main activity (the first spending its own uses) again for a spell slot instead (the
   * official "Expend Slot & Adopt Form" shape). When the slot "restores your use of it", a utility
   * activity gives the use back for the slot instead (the official "Restore Use"). Left alone when an
   * enricher already offers a slot or forward activity.
   */
  _addSpellSlotAlternative() {
    if (!this.parseDescriptionLimits) return;
    if (!("activities" in this.data.system) || !("uses" in this.data.system)) return;
    if (!this.data.system.uses?.max) return;
    const slot = DDBDataUtils.getDescriptionSlotAlternative(this.ddbDefinition.description ?? "")
      ?? DDBDataUtils.getDescriptionSlotAlternative(this.limitParentDescription);
    if (!slot) return;

    const activities = Object.values(this.data.system.activities ?? {}) as I5eActivityBase[];
    const offersSlot = activities.some((activity) => activity.type === "forward"
      || (activity.consumption?.targets ?? []).some((target) => target.type === "spellSlots"));
    if (offersSlot) return;

    const slotCost: I5eConsumptionTarget = {
      type: "spellSlots",
      value: "1",
      target: `${slot.level}`,
      scaling: { mode: "level", formula: "" },
    };

    if (slot.restore) {
      this._addRestoreActivity("Spend Spell Slot to Restore Use", slotCost);
      return;
    }

    // the limit is the feature's main use: the first activity spending it
    const target = activities.find((activity) => (activity.consumption?.targets ?? [])
      .some((consumption) => (consumption.type === "itemUses" && !consumption.target) || consumption.type === "activityUses"));
    if (!target) return;
    const forward = this._getForwardActivity({
      name: `Expend Slot & ${target.name || this.data.name}`,
      nameIdPostfix: "slot",
    }, {
      generateActivation: true,
      generateConsumption: true,
      generateRange: false,
      generateTarget: false,
      consumptionOverride: {
        spellSlot: true,
        targets: [slotCost],
        scaling: { allowed: true, max: "" },
      },
    });
    forward.data.activity = { id: target._id };
    forward.data.activation = foundry.utils.deepClone(target.activation);
    foundry.utils.setProperty(this.data, `system.activities.${forward.data._id}`, forward.data);
  }

  /** A no-action utility that gives the feature's use back for the given cost. */
  _addRestoreActivity(name: string, cost: I5eConsumptionTarget) {
    const activity = this.getActivity({
      typeOverride: "utility",
      name,
      nameIdPostfix: "restore",
    }, {
      noeffect: true,
      generateActivation: true,
      generateConsumption: true,
      generateRange: false,
      generateTarget: false,
      activationOverride: { type: "special", value: null, condition: "No action required" },
      consumptionOverride: {
        targets: [
          { type: "itemUses", target: "", value: "-1", scaling: { mode: "", formula: "" } },
          cost,
        ],
        scaling: { allowed: false, max: "" },
      },
    });
    if (!activity) return;
    foundry.utils.setProperty(this.data, `system.activities.${activity.data._id}`, activity.data);
    // a feature named as the target ("Rage") is linked to the actor's item after import
    if (cost.type === "itemUses" && cost.target) foundry.utils.setProperty(this.data, "flags.ddbimporter.replaceActivityUses", true);
  }

  /**
   * "...unless you expend two uses of your Rage (no action required) to restore your use of it": a
   * utility activity that gives the feature's use back for that cost (the official "Recharge with
   * Rage" shape). Exhaustion is gained through a negative attribute consumption, as official does.
   * Left alone when an enricher already restores the use.
   */
  _addRestoreUseAlternative() {
    if (!this.parseDescriptionLimits) return;
    if (!("activities" in this.data.system) || !("uses" in this.data.system)) return;
    if (!this.data.system.uses?.max) return;
    const restore = DDBDataUtils.getDescriptionRestoreAlternative(this.ddbDefinition.description ?? "")
      ?? DDBDataUtils.getDescriptionRestoreAlternative(this.limitParentDescription);
    if (!restore) return;

    const activities = Object.values(this.data.system.activities ?? {}) as I5eActivityBase[];
    const restores = activities.some((activity) => (activity.consumption?.targets ?? [])
      .some((target) => target.type === "itemUses" && !target.target && Number(target.value) < 0));
    if (restores) return;

    const cost: I5eConsumptionTarget = restore.resource
      ? { type: "itemUses", target: restore.resource, value: `${restore.count}`, scaling: { mode: "", formula: "" } }
      : { type: "attribute", target: "attributes.exhaustion", value: `${-restore.count}`, scaling: { mode: "", formula: "" } };
    this._addRestoreActivity(restore.resource ? `Spend ${restore.resource} to Restore Use` : "Gain Exhaustion to Restore Use", cost);
  }

  /**
   * Uses read from the text belong to the feature's one action: a lone activity that spends nothing
   * spends them. With several activities the limit may cover only one of them, so they are left alone.
   */
  _consumeDescriptionUses() {
    if (!this.usesFromDescription || !("activities" in this.data.system)) return;
    if (!this.data.system.uses?.max) return;
    const activities = Object.values(this.data.system.activities ?? {}) as I5eActivityBase[];
    if (activities.length !== 1) return;
    const activity = activities[0];
    if ((activity.consumption?.targets ?? []).length > 0) return;
    foundry.utils.setProperty(activity, "consumption.targets", [{
      type: this.usesOnActivity ? "activityUses" : "itemUses",
      target: "",
      value: "1",
      scaling: { mode: "", formula: "" },
    }]);
  }

  /** The identifier a feature gets when its enricher names none. */
  _defaultIdentifier(): string {
    return DDBDataUtils.featureIdentifier(this.originalName, this.klass);
  }

  async _final() {
    this.identifier = this.enricher.identifier ?? this._defaultIdentifier();
    this.data.system.identifier = this.identifier;

    this._reconcileDeferredConsumption();
    this._consumeDescriptionUses();
    this._addSpellSlotAlternative();
    this._addRestoreUseAlternative();
    this._finaliseActivityDescriptions();

    if (this.ddbDefinition.hintImage) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.ddbImg", this.ddbDefinition.hintImage.split("?")[0]);
    }
  }
}
