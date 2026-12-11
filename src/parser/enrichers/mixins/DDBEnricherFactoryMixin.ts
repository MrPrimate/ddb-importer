import { utils, logger, DDBEffectImporter, DDBMacros, CompendiumHelper } from "../../../lib/_module";
import DDBSummonsManager from "../../companions/DDBSummonsManager";
import { resolveTransformProfileUuids } from "../../companions/types/TransformProfiles";
import { DDBDataUtils, DDBDescriptions, DDBTemplateStrings, SpeciesLineage } from "../../lib/_module";
import { AutoEffects, EnchantmentEffects, ChangeHelper, EffectGenerator, MidiEffects } from "../effects/_module";
import type DDBCharacter from "../../DDBCharacter";
import type DDBEnricherData from "../data/DDBEnricherData";
import RegionBehaviorSettings from "../../../lib/RegionBehaviorSettings";
import RegionDisplayProfiles from "../../../lib/RegionDisplayProfiles";
import { REGION_DISPLAY_BEHAVIOR_TYPE } from "../../../config/regionDisplayProfiles";
import EffectPresentation from "../effects/EffectPresentation";
import ActionIcons from "../effects/ActionIcons";
import BehaviorHelper from "../effects/BehaviorHelper";

interface IActivityDataStructure {
  activities: Record<string, I5eActivity>;
  effects: I5eEffectData[];
  advancements: I5eAdvancement[];
  nameData?: Record<string, string[]>;
  // copied activities the source feature's enricher made free (noConsumeTargets), by their new ids
  freeActivityIds?: string[];
}

interface IDelegateSpec {
  default: (self: DDBEnricherFactoryMixin<any>) => any;
  // If true, use the default value when the loaded enricher gives an
  // undefined value. Only additionalActivities sets this option.
  coalesceMissing?: boolean;
}

// Each row in this table makes one delegate getter. The loop after the
// class body installs the getters. The interface after the class body
// declares their types. Each default value is a function. A function
// result is a new array or object on each read.
const DELEGATED_GETTERS = {
  type: { default: () => null },
  activity: { default: () => null },
  effects: { default: () => [] },
  override: { default: () => null },
  additionalActivities: { default: () => [], coalesceMissing: true },
  additionalAdvancements: { default: () => [] },
  useDefaultAdditionalActivities: { default: (self) => !self.isAction },
  usesOnActivity: { default: () => false },
  documentStub: { default: () => null },
  clearAutoEffects: { default: () => false },
  clearAutoStatusEffect: { default: () => false },
  addAutoAdditionalActivities: { default: () => true },
  keepParsedActivities: { default: () => false },
  addToDefaultAdditionalActivities: { default: () => false },
  builtFeaturesFromActionFilters: { default: () => [] },
  itemMacro: { default: () => null },
  setMidiOnUseMacroFlag: { default: () => null },
  stopDefaultActivity: { default: () => false },
  parseAllChoiceFeatures: { default: () => false },
  noChoiceBuild: { default: () => false },
  mergeChoiceActivities: { default: () => false },
  noSuppressedChoiceModifiers: { default: () => false },
  ddbMacroDescriptionData: { default: () => null },
  summonsFunction: { default: () => null },
  generateSummons: { default: () => false },
  noVersatile: { default: () => false },
  noDescriptionSpells: { default: () => false },
  ignoredDescriptionSpells: { default: () => [] },
  choiceComponentFeatureName: { default: () => null },
  identifier: { default: () => null },
  combineGrantedDamageModifiers: { default: () => false },
  combineDamageTypes: { default: () => false },
} satisfies Partial<Record<keyof DDBEnricherData, IDelegateSpec>>;

// The interface after the class body declares the delegate getters. The
// defineProperty loop installs all of these getters at run time. Thus the
// declaration merge is safe.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
abstract class DDBEnricherFactoryMixin<THint = string> {

  NAME_HINTS_2014: Record<string, THint> = {};
  NAME_HINT_2014_INCLUDES: Record<string, string> = {};
  NAME_HINTS: Record<string, THint> = {};
  NAME_HINT_INCLUDES: Record<string, string> = {};
  // Kept as `any` deliberately: this is the permissive supertype that subclasses narrow.
  // The mixin consumes ENRICHERS flat (`new this.ENRICHERS[hint]`) while some subclasses
  // (e.g. DDBMonsterFeatureEnricher) override it with a nested shape; tightening the base to
  // either shape would break the other subclass's property override. Subclasses type their own
  // maps with `Record<string, EnricherConstructor>` (see data/DDBEnricherData.ts).
  abstract ENRICHERS: Record<string, any>;
  abstract FALLBACK_ENRICHERS: Record<string, any>;

  ddbParser: TDDBParsers;
  document: IEnricherItems;
  name: string | null;
  isCustomAction: boolean;
  activityGenerator: TActivityGenerator | null;
  is2014: boolean | null;
  is2024: boolean | null;
  useLookupName: boolean;
  effectType: string;
  enricherType: string;
  fallbackEnricher: string | null;
  manager: DDBSummonsManager | null;
  loadedEnricher: DDBEnricherData | null;
  _originalActivity: I5eActivity | null;
  notifier: NotifierV1 | null;
  hintName: string | null;
  defaultActionFeatures: Record<string, any>;
  customActionFeatures: Record<string, any>;
  // "spell" used by the spell enricher; the actions map itself is keyed by IActionTypes
  ddbActionType: IActionTypes | "spell" | null;
  // set when _buildFeaturesFromAction generates a matching feature
  activityNameMatchFeature: Record<string, any> | null;

  _loadEnricherData(): DDBEnricherData | null {
    const isHomebrew = foundry.utils.getProperty(this.ddbParser, "ddbDefinition.isHomebrew");
    if (isHomebrew) return null;
    if (!this.ENRICHERS?.[this.hintName!]) {
      if (utils.isFunction((this as any)._defaultNameLoader)) return (this as any)._defaultNameLoader();
      return null;
    }
    return new this.ENRICHERS[this.hintName!]({
      ddbEnricher: this,
    });
  }

  _loadFallbackEnricherData(): void {
    if (!this.fallbackEnricher) return;
    if (!this.FALLBACK_ENRICHERS[this.fallbackEnricher]) return;
    const loadedEnricher = new this.FALLBACK_ENRICHERS[this.fallbackEnricher]({
      ddbEnricher: this,
    });
    this.loadedEnricher = loadedEnricher;
  }

  _getEnricherMatches(): void {
    const loadedEnricher = this._loadEnricherData();
    if (!loadedEnricher) {
      this._loadFallbackEnricherData();
      return;
    }
    this.loadedEnricher = loadedEnricher;
  }

  /**
   * The name enrichers are matched by: DDB's own name for an item, which a character import's
   * nickname (in `name`) does not change, and `name` for every other document (only the item parser
   * keeps DDB's name apart).
   */
  get lookupName(): string | null {
    return (this.ddbParser as { ddbName?: string } | null | undefined)?.ddbName ?? this.name;
  }

  _getNameHint(): void {
    if (this.isCustomAction) return;
    const raw = (this.is2014 ? this.NAME_HINTS_2014[this.lookupName!] : null)
      ?? this.NAME_HINTS[this.lookupName!];
    if (typeof raw === "string") {
      this.hintName = raw;
      return;
    }

    if (this.is2014) {
      const keys = Object.keys(this.NAME_HINT_2014_INCLUDES);
      const hint = keys.find((key) => this.lookupName!.includes(key));
      if (hint) {
        this.hintName = this.NAME_HINT_2014_INCLUDES[hint];
        return;
      }
    }

    const keys = Object.keys(this.NAME_HINT_INCLUDES);
    const hint = keys.find((key) => this.lookupName!.includes(key));
    if (hint) {
      this.hintName = this.NAME_HINT_INCLUDES[hint];
      return;
    }

    this.hintName = this.lookupName;
  }

  async _prepare(): Promise<void> {
    this._getNameHint();
    this._getEnricherMatches();
    if (!this.ddbParser.isAction && !this.ddbParser.forceDefaultActionBuild) {
      await this._buildDefaultActionFeatures();
    }
  }

  get ddbMacroDescription(): string {
    const data = this.ddbMacroDescriptionData;
    if (!data) return "";

    //   name: "fontOfMagic",
    //   label: "Font of Magic Macro", // optional
    //   type: "spell",
    //   parameters: "", // optional
    // };

    const parameters = data.parameters
      ? ` functionParams="${data.parameters}`
      : "";
    const label = data.label
      ? `{${data.label}}`
      : "";

    return `<hr><div class="ddb-macros-container"><p>[[/ddbifunc functionName="${data.name}" functionType="${data.type}"${parameters}]]${label}</div></p></div>`;
  }

  constructor({
    activityGenerator = null, effectType = "basic", enricherType = "general", notifier = null, fallbackEnricher = null,
    ddbActionType = null,
  }: {
    activityGenerator?: TActivityGenerator | null;
    effectType?: string;
    enricherType?: string;
    notifier?: NotifierV1 | null;
    fallbackEnricher?: string | null;
    ddbActionType?: IActionTypes | "spell" | null;
  } = {}) {
    // parser and document are null until load() provides them; the types stay
    // non-null as the enricher contract is load-before-use throughout
    this.ddbParser = null as unknown as TDDBParsers;
    this.document = null as unknown as IEnricherItems;
    this.name = null;
    this.isCustomAction = false;
    this.activityGenerator = activityGenerator;
    this.is2014 = null;
    this.is2024 = null;
    this.useLookupName = false;
    this.effectType = effectType;
    this.enricherType = enricherType;
    this.fallbackEnricher = fallbackEnricher;
    this.manager = null;
    this.loadedEnricher = null;
    this._originalActivity = null;
    this.notifier = notifier;
    this.hintName = null;
    this.defaultActionFeatures = {};
    this.customActionFeatures = {};
    this.ddbActionType = ddbActionType;
    this.activityNameMatchFeature = null;
  }

  async load({
    ddbParser,
    document,
    name = null,
    is2014 = null,
    fallbackEnricher = null,
  }: {
    ddbParser?: TDDBParsers;
    document?: IEnricherItems;
    name?: string | null;
    is2014?: boolean | null;
    fallbackEnricher?: string | null;
  } = {}): Promise<void> {
    if (fallbackEnricher) this.fallbackEnricher = fallbackEnricher;
    // all call sites pass a parser; document-only loads are the theoretical fallback
    this.ddbParser = ddbParser ?? (null as unknown as TDDBParsers);
    const doc = ddbParser?.data ?? document;
    if (!doc) logger.warn("DDBEnricher.load called without a parser or document", { name });
    this.document = doc ?? (null as unknown as IEnricherItems);
    this.name = ddbParser?.originalName ?? name ?? doc?.flags?.ddbimporter?.originalName ?? doc?.name ?? null;
    this.isCustomAction = doc?.flags?.ddbimporter?.isCustomAction ?? false;
    this.is2014 = is2014 ?? this.ddbParser?.is2014 ?? doc?.flags?.ddbimporter?.is2014 ?? false;
    this.is2024 = !this.is2014;
    this.useLookupName = false;
    await this._prepare();
  }

  async init(): Promise<void> {
    this.manager = new DDBSummonsManager({ notifier: this.notifier });
    await this.manager.init();
  }

  get data(): IEnricherItems {
    return this.ddbParser?.data ?? this.document;
  }

  set data(data: IEnricherItems) {
    if (this.ddbParser?.data) this.ddbParser.data = data;
    else if (this.document) this.document = data;
  }

  get originalActivity(): I5eActivity | null {
    return this._originalActivity;
  }

  set originalActivity(activity: I5eActivity | null) {
    this._originalActivity = activity;
  }

  get isAction(): boolean {
    return this.ddbParser.isAction ?? false;
  }

  /**
   * Enchantment profiles name their rider activities by id. When an action document's activities
   * are copied onto this document under new keys, point the riders at those keys: in the copied
   * enchant activities' effect links (which the item's `flags.dnd5e.riders` is rebuilt from) and in
   * the copied effects' hint flags.
   */
  static remapActivityRiders(
    { activities, effects }: { activities: Record<string, I5eActivity>; effects: { flags?: Record<string, any> }[] },
    renamedKeys: Map<string, string>,
  ): void {
    if (renamedKeys.size === 0) return;
    const remap = (ids: string[]): string[] => ids.map((id) => renamedKeys.get(id) ?? id);
    for (const activity of Object.values(activities)) {
      for (const link of activity.effects ?? []) {
        if (link.riders?.activity) link.riders.activity = remap(link.riders.activity);
      }
    }
    for (const effect of effects) {
      const ddbFlags = effect.flags?.ddbimporter;
      if (Array.isArray(ddbFlags?.activityRiders)) ddbFlags.activityRiders = remap(ddbFlags.activityRiders);
    }
  }

  static async getCompendiumSpellUuidsFromNames(names: string[], { use2024Spells }: { use2024Spells?: boolean; getDocuments?: boolean } = {}): Promise<ICompendiumLookup[]> {
    const spellChoice = utils.getSetting<string>("munching-policy-force-spell-version");
    const spells = await CompendiumHelper.retrieveCompendiumSpellReferences(names, {
      use2024Spells: (use2024Spells ?? spellChoice === "FORCE_2024"),
    });

    return spells;
  }


  async _addCompendiumSpellToCastActivity(spell: string, activity: I5eCastActivity, { use2024Spells = false, anyRules = false }: { use2024Spells?: boolean; anyRules?: boolean } = {}): Promise<I5eCastActivity> {
    let spellIndex = await DDBEnricherFactoryMixin.getCompendiumSpellUuidsFromNames([spell], { use2024Spells });
    // opt-in (addSpellUuidAnyRules): a spell with no printing in the feature's ruleset (the 2014-only
    // Snare on the 2024 Warlord's Nature's Gift) is cast from the other ruleset rather than leaving
    // the cast without a spell
    if (anyRules && (!spellIndex || spellIndex.length === 0)) {
      spellIndex = await DDBEnricherFactoryMixin.getCompendiumSpellUuidsFromNames([spell], { use2024Spells: !use2024Spells });
      if (spellIndex?.length) logger.debug(`Cast of ${spell} uses the ${use2024Spells ? "2014" : "2024"} printing: none in the feature's ruleset`);
    }
    if (!spellIndex || spellIndex.length === 0) {
      logger.warn(`No compendium spell found for ${spell}`);
      // the spell parse keeps DDB's copy of a feature-cast spell whose cast found none; a partial
      // stand-in character (the class audit passes one) does not track casts
      const ddbCharacter = this.ddbParser?.ddbCharacter;
      if (typeof ddbCharacter?.recordFeatureCastFailure === "function") ddbCharacter.recordFeatureCastFailure(spell);
      return activity;
    }

    foundry.utils.setProperty(activity, "spell.uuid", spellIndex[0].uuid);

    return activity;

  }

  // The single setting gate for enricher-driven snippet handling; the two
  // strategies below assume the gate has already been applied.
  _applyActivitySnippet(activity: IActivityData, overrideData: IDDBActivityData): void {
    if (utils.getSetting<boolean>("add-ddb-snippets-to-activities") !== true) return;
    const hint = overrideData.useActivitySnippet;
    const lookup = hint && hint !== true ? hint : undefined;
    if (lookup?.section) {
      this._applyActivitySectionSnippet(activity, overrideData, lookup.section, lookup.feature);
    } else if (hint) {
      this._applySelectedActionSnippet(activity, hint);
    } else {
      this._applyActivitySectionSnippet(activity, overrideData);
    }
  }

  _applySelectedActionSnippet(activity: IActivityData, hint: true | IDDBActivitySnippetLookup): void {
    const lookup = hint === true ? {} : hint;
    const name = lookup.name ?? activity.name?.trim();
    const type = lookup.type ?? (foundry.utils.getProperty(this.ddbParser, "type") as IActionTypes | undefined);
    if (!name || !type) {
      logger.debug(`Unable to resolve an action lookup for a ${this.ddbParser?.originalName} activity snippet`, {
        lookup,
        activity,
        this: this,
      });
      return;
    }
    const actions = this._getActivityActions({ name, type });
    if (actions.length === 0) {
      // A missing action is a normal state - it usually hangs off a builder
      // toggle the character has switched off - and the inherited parent
      // snippet still covers the card.
      logger.debug(`No "${name}" ${type} action found for ${this.ddbParser.originalName}; its activity snippet was not applied`, {
        name,
        type,
        this: this,
      });
      return;
    }
    if (actions.length > 1) {
      logger.warn(`Multiple "${name}" ${type} actions found for ${this.ddbParser.originalName}; using the first activity snippet`, {
        name,
        type,
        actions,
        this: this,
      });
    }
    const action = actions[0];
    const source = action.snippet?.trim() || action.description?.trim() || "";
    if (!source) return;
    const value = DDBTemplateStrings.parseSnippet({
      ddbData: this.ddbParser.ddbData,
      rawCharacter: this.ddbParser.rawCharacter,
      text: source,
      feature: action,
    });
    foundry.utils.setProperty(activity, "description.value", value);
  }

  /**
   * Narrow an inherited whole-document snippet down to the section that describes the activity.
   * An enricher can name that section outright when the activity name does not
   * resemble it. otherwise the activity's own name is looked up. A named section can also be read
   * from another of the character's class features (featureName) when the activity's rules are
   * printed there.
   */
  _applyActivitySectionSnippet(
    activity: IActivityData, overrideData: IDDBActivityData, sectionName?: string, featureName?: string,
  ): void {
    const rawCharacter = this.ddbParser?.rawCharacter;
    if (rawCharacter?.type !== "character") return;
    if (foundry.utils.hasProperty(overrideData, "data.description.value")) return;

    const activityName = sectionName?.trim() || activity.name?.trim();
    const definition = this.ddbParser.ddbDefinition;
    if (!activityName || !definition) return;

    const ddbData = this.ddbParser.ddbData;
    const feature = this.ddbParser.ddbFeature ?? definition;
    const parse = (source: string): string =>
      DDBTemplateStrings.parseSnippet({ ddbData, rawCharacter, text: source, feature });

    // Do not replace a description authored by an enricher/activity builder.
    const existing = foundry.utils.getProperty(activity, "description.value") as string | undefined;
    if (existing?.trim()) {
      const normalizedExisting = DDBDescriptions.normalizeSectionLabel(existing);
      const inheritedSources = [
        foundry.utils.getProperty(this.ddbParser, "snippet") as string | undefined,
        definition.snippet,
      ].filter((source): source is string => Boolean(source?.trim()));
      const matchesInherited = inheritedSources.some((source) =>
        DDBDescriptions.normalizeSectionLabel(source) === normalizedExisting
        || DDBDescriptions.normalizeSectionLabel(parse(source)) === normalizedExisting,
      );
      if (!matchesInherited) return;
    }

    const otherFeature = featureName && ddbData
      ? DDBDataUtils.getClassFeature({ ddbData, featureName })
      : undefined;
    if (featureName && !otherFeature) {
      // the character has not reached the feature, or this printing does not have it
      logger.debug(`No "${featureName}" class feature found for the ${this.ddbParser.originalName} activity snippet`, {
        activity,
        this: this,
      });
      return;
    }
    const sectionFeature = otherFeature ?? feature;
    const sources = (otherFeature
      ? [otherFeature.definition.snippet, otherFeature.definition.description]
      : [
        definition.snippet,
        definition.description,
        foundry.utils.getProperty(this.ddbParser, "snippet") as string | undefined,
        foundry.utils.getProperty(this.ddbParser, "description") as string | undefined,
      ]).filter((source): source is string => Boolean(source?.trim()));

    // An action document's own snippet already describes the action, so it must not be
    // swapped for a section describing that same thing, only for one describing something
    // else. This is how a secondary activity (e.g. "Autumn (Save)") finds its rules.
    // Explicit sections are always honoured.
    const documentName = this.ddbParser.isAction && !sectionName
      ? DDBDescriptions.normalizeSectionLabel(this.ddbParser.originalName ?? definition.name ?? "")
      : "";

    for (const source of new Set(sources)) {
      const match = DDBDescriptions.matchActivitySection(source, activityName, {
        exactOnly: Boolean(sectionName),
      });
      if (!match) continue;
      if (documentName !== "" && match.label === documentName) continue;
      const value = DDBTemplateStrings.parseSnippet({ ddbData, rawCharacter, text: match.section, feature: sectionFeature });
      foundry.utils.setProperty(activity, "description.value", value);
      return;
    }

    if (sectionName) {
      // 2014 and 2024 source variants ship different snippets
      logger.debug(`No "${sectionName}" section found for ${featureName ?? this.ddbParser.originalName}`, {
        activity,
        this: this,
      });
    }
  }

  /**
   * Records an activity the enricher made free (noConsumeTargets) so the post-import consumption
   * links in parser/character/consumptionLinking.ts leave it alone. Those links give every activity
   * on a pooled document (Channel Divinity, maneuver points) the pool's cost, and an empty target
   * list reads to them as "not linked yet". Ids are preferred; an activity without one is recorded
   * by name.
   */
  _markActivityConsumesNothing(activity: { _id?: string | null; name?: string | null }): void {
    const id = activity._id;
    const flag = id ? "flags.ddbimporter.ignoredConsumptionActivityIds" : "flags.ddbimporter.ignoredConsumptionActivities";
    const value = id ?? activity.name;
    if (!value) return;
    const current = (foundry.utils.getProperty(this.data, flag) as string[] | undefined) ?? [];
    if (!current.includes(value)) foundry.utils.setProperty(this.data, flag, [...current, value]);
  }

  /**
   * Makes an activity own its target before an enricher writes into it. dnd5e's `_setOverride` lays
   * a spell's target over a spell activity's, and the cast spell's over a cast activity's, unless the
   * activity's `target.override` is set, so an enricher's target would otherwise be silently dropped
   * (Wind Sprint's "self" showed the spell's "1 creature"). On a spell activity each section
   * (`template`, `affects`) starts from the spell's, which is what dnd5e showed until now, so a patch
   * of a count or a size keeps the rest. A section the enricher gives a different type starts empty
   * instead, as the spell's count, special or size describe the spell's type, not the enricher's. A
   * cast activity cannot see its spell at build time and keeps its own block.
   * @returns true when the activity took ownership in this call
   */
  _ownInheritedTarget(activity: IActivityData, named: Partial<Record<"template" | "affects", string>>): boolean {
    if (activity.target?.override) return false;
    const isSpell = foundry.utils.getProperty(this.data, "type") === "spell";
    if (!isSpell && activity.type !== "cast") return false;
    activity.target ??= {} as I5eActivityTarget;
    const spellTarget = isSpell
      ? foundry.utils.getProperty(this.data, "system.target") as I5eActivityTarget | undefined
      : undefined;
    for (const section of ["template", "affects"] as const) {
      const spellSection = spellTarget?.[section];
      if (!spellSection) continue;
      const type = named[section];
      if (type !== undefined && type !== (spellSection.type ?? "")) continue;
      foundry.utils.setProperty(activity.target, section, foundry.utils.deepClone(spellSection));
    }
    activity.target.override = true;
    return true;
  }

  async _applyActivityDataOverride(activity: IActivityData, overrideData: IDDBActivityData): Promise<I5eActivity> {
    if (overrideData.name) activity.name = overrideData.name;
    if (overrideData.id) activity._id = overrideData.id;

    if (overrideData.parent) {
      for (const parent of overrideData.parent) {
        const lookupName = foundry.utils.getProperty(this.data, "flags.ddbimporter.dndbeyond.lookupName");
        if (lookupName !== parent.lookupName) continue;

        // TODO check this still works right?
        const base = foundry.utils.deepClone(overrideData) as IDDBActivityData;
        delete base.parent;
        overrideData = foundry.utils.mergeObject(base, parent) as unknown as IDDBActivityData;
      }
    }

    this._applyActivitySnippet(activity, overrideData);

    if (overrideData.noConsumeTargets) {
      foundry.utils.setProperty(activity, "consumption.targets", []);
      // an explicit opt-out must not be undone by the deferred consumption
      // reconciliation in DDBFeatureMixin._final()
      const awaitingUses = foundry.utils.getProperty(this.ddbParser ?? {}, "_activitiesAwaitingUses") as Set<string> | undefined;
      if (activity._id) awaitingUses?.delete(activity._id);
    }
    if (overrideData.addItemConsume) {
      const consumptionTargets: I5eConsumptionTarget[] = [{
        type: "itemUses",
        target: overrideData.itemConsumeTargetName ?? "",
        value: overrideData.itemConsumeValue ?? "1",
        scaling: {
          mode: overrideData.addScalingMode ?? "",
          formula: overrideData.addScalingFormula ?? "",
        },
      }];
      foundry.utils.setProperty(activity, "consumption.targets", consumptionTargets);
      if (overrideData.itemConsumeTargetName && overrideData.itemConsumeTargetName !== "") {
        foundry.utils.setProperty(this.data, "flags.ddbimporter.replaceActivityUses", true);
      }
    }
    if (overrideData.addActivityConsume) {
      const consumptionTargets = (foundry.utils.getProperty(activity, "consumption.targets") as I5eConsumptionTarget[] | undefined) ?? [];
      consumptionTargets.push({
        type: "activityUses",
        target: "",
        value: overrideData.activityConsumeValue ?? "1",
        scaling: {
          mode: overrideData.addActivityScalingMode ?? "",
          formula: overrideData.addActivityScalingFormula ?? "",
        },
      });
      foundry.utils.setProperty(activity, "consumption.targets", consumptionTargets);
    }
    if (overrideData.addSpellSlotConsume) {
      const consumptionTargets = (foundry.utils.getProperty(activity, "consumption.targets") as I5eConsumptionTarget[] | undefined) ?? [];
      consumptionTargets.push({
        type: "spellSlots",
        target: overrideData.spellSlotConsumeTarget ?? "",
        value: overrideData.spellSlotConsumeValue ?? "1",
        scaling: {
          mode: overrideData.addSpellSlotScalingMode ?? "",
          formula: overrideData.addSpellSlotScalingFormula ?? "",
        },
      });
      foundry.utils.setProperty(activity, "consumption.targets", consumptionTargets);
    }

    if (overrideData.additionalConsumptionTargets) {
      const consumptionTargets = (foundry.utils.getProperty(activity, "consumption.targets") as I5eConsumptionTarget[] | undefined) ?? [];
      consumptionTargets.push(...overrideData.additionalConsumptionTargets);
      foundry.utils.setProperty(activity, "consumption.targets", consumptionTargets);
    }

    if (overrideData.addConsumptionScalingMax !== undefined) {
      foundry.utils.setProperty(activity, "consumption.scaling", {
        allowed: true,
        max: overrideData.addConsumptionScalingMax,
      });
    }

    if (overrideData.removeSpellSlotConsume || overrideData.noSpellslot) {
      foundry.utils.setProperty(activity, "consumption.spellSlot", false);
    }

    // a hint on an activity the enricher already owns the target of (overrideTarget, or a data
    // target stating its override) leaves that target as the enricher built it
    const dataTarget = utils.isFunction(overrideData.data) ? undefined : overrideData.data?.target;
    const ownsTarget = overrideData.overrideTarget || overrideData.overrideTemplate
      || (dataTarget !== undefined && "override" in dataTarget);
    const inheritedTarget = (overrideData.targetSelf || overrideData.targetType) && !ownsTarget
      ? this._ownInheritedTarget(activity, { affects: overrideData.targetType ?? "self" })
      : false;

    if (overrideData.targetSelf) {
      foundry.utils.setProperty(activity, "target.affects.type", "self");
    }

    if (overrideData.targetType) {
      if (activity.target?.affects) {
        foundry.utils.setProperty(activity, "target.affects.type", overrideData.targetType);
        if (overrideData.targetCount) {
          foundry.utils.setProperty(activity, "target.affects.count", overrideData.targetCount);
        }
        if (overrideData.targetChoice) {
          foundry.utils.setProperty(activity, "target.affects.choice", overrideData.targetChoice);
        }
      } else {
        const ownedTemplate = inheritedTarget ? activity.target?.template : undefined;
        foundry.utils.setProperty(activity, "target", {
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
            count: overrideData.targetCount ?? "",
            type: overrideData.targetType,
            choice: overrideData.targetChoice ?? false,
            special: "",
          },
          prompt: true,
          ...(inheritedTarget ? { override: true } : {}),
          ...(ownedTemplate ? { template: ownedTemplate } : {}),
        });
      }
      if ([undefined, null, ""].includes(foundry.utils.getProperty(activity, "range.units") as string)) {
        foundry.utils.setProperty(activity, "range", {
          value: null,
          units: "self",
          special: "",
        });
      }
    }

    if (overrideData.rangeType) {
      foundry.utils.setProperty(activity, "range", {
        value: overrideData.rangeValue ?? null,
        units: overrideData.rangeType,
        special: overrideData.rangeSpecial ?? "",
      });
    }

    // dnd5e `_setOverride("range")` merges a weapon's or spell's own range over an activity range
    // without override, so a self range has to own its range block. targetType's self range above
    // stays un-overridden on purpose: it is a fallback that the weapon's or spell's range should replace.
    if (overrideData.rangeSelf) {
      foundry.utils.setProperty(activity, "range", {
        value: null,
        units: "self",
        special: "",
        override: true,
      });
    }

    if (overrideData.noTemplate) {
      foundry.utils.setProperty(activity, "target.template", {
        count: "",
        contiguous: false,
        type: "",
        size: "",
        width: "",
        height: "",
        units: "ft",
      });
      foundry.utils.setProperty(activity, "target.prompt", false);
      // blanking the activity's own template is not enough: dnd5e's `_setOverride`
      // merges the ITEM's target over any activity whose `target.override` is false,
      // putting the spell's template straight back. An activity that wants no
      // template has to own its target block.
      foundry.utils.setProperty(activity, "target.override", true);
    }

    if (overrideData.overrideTemplate || overrideData.overrideTarget) {
      foundry.utils.setProperty(activity, "target.override", true);
    }

    if (overrideData.overrideRange) {
      foundry.utils.setProperty(activity, "range.override", true);
    }

    if (overrideData.activationType) {
      // dnd5e `_setOverride` replaces a spell activity's activation with the spell's casting time,
      // and a cast activity's with the cast spell's, unless the activity owns it: a Bonus Action
      // follow-up (Heat Metal) silently became an action. A hint naming the type always means the
      // activity's own. Nothing else inherits an activation, so other activities keep no flag.
      const inheritsActivation = foundry.utils.getProperty(this.data, "type") === "spell" || activity.type === "cast";
      activity.activation = {
        type: overrideData.activationType,
        value: overrideData.activationValue ?? activity.activation?.value ?? 1,
        condition: overrideData.activationCondition ?? activity.activation?.condition ?? "",
        ...(inheritsActivation ? { override: true } : {}),
      };
    } else {
      const isSpell = foundry.utils.getProperty(this.data, "type") === "spell";
      if ((overrideData.activationValue || overrideData.activationCondition) && isSpell && !activity.activation?.override) {
        // a value or condition alone patches the casting time the spell shows (Alarm's "Designated
        // creatures do not set off the alarm"), so the activity takes the spell's activation as its
        // own first; a cast activity cannot see its spell here and is left as it is
        const spellActivation = foundry.utils.getProperty(this.data, "system.activation") as I5eActivityActivation | undefined;
        activity.activation = { ...activity.activation, ...spellActivation, override: true };
      }
      if (overrideData.activationValue) {
        foundry.utils.setProperty(activity, "activation.value", overrideData.activationValue);
      }
    }
    if (overrideData.activationCondition) {
      foundry.utils.setProperty(activity, "activation.condition", overrideData.activationCondition);
    }

    if (overrideData.overrideActivation) {
      foundry.utils.setProperty(activity, "activation.override", true);
    }

    if (overrideData.midiManualReaction && AutoEffects.effectModules().midiQolInstalled) {
      activity.useConditionText = "false";
    }

    if (overrideData.midiDamageReaction && AutoEffects.effectModules().midiQolInstalled) {
      activity.useConditionText = `reaction == 'isDamaged'`;
    }

    if (overrideData.midiHealingReaction && AutoEffects.effectModules().midiQolInstalled) {
      activity.useConditionText = `reaction == 'isHealed'`;
    }

    if (overrideData.midiSaveReaction && AutoEffects.effectModules().midiQolInstalled) {
      activity.useConditionText = `reaction == 'isSaveFail'`;
    }

    if (overrideData.midiUseCondition && AutoEffects.effectModules().midiQolInstalled) {
      activity.useConditionText = overrideData.midiUseCondition;
    }

    if (foundry.utils.hasProperty(overrideData, "flatAttack")) {
      foundry.utils.setProperty(activity, "attack.bonus", overrideData.flatAttack);
      foundry.utils.setProperty(activity, "attack.flat", true);
    }

    if (overrideData.removeDamageParts) {
      foundry.utils.setProperty(activity, "damage.parts", []);
    }

    if (overrideData.damageParts) {
      const damageParts = (foundry.utils.getProperty(activity, "damage.parts") as Partial<I5eDamagePart>[] | undefined) ?? [];
      foundry.utils.setProperty(activity, "damage.parts", damageParts.concat(overrideData.damageParts));
    }

    const isSummon = activity.type === "summon" || overrideData.type === "summon";

    if (isSummon) {
      foundry.utils.setProperty(activity, "midiProperties", {
        autoTargetAction: "none",
        confirmTargets: "never",
      });
    }

    if (overrideData.profileKeys && isSummon && this.manager) {
      this.manager.addProfilesToActivity(activity as I5eSummonActivity, overrideData.profileKeys, overrideData.summons);
    }

    if (overrideData.allowCritical) {
      foundry.utils.setProperty(activity, "damage.critical.allow", true);
    }

    // after the summon branch, which replaces midiProperties wholesale
    if (overrideData.midiOtherActivityCompatible !== undefined) {
      foundry.utils.setProperty(activity, "midiProperties.otherActivityCompatible", overrideData.midiOtherActivityCompatible);
    }

    if (overrideData.requireMagic !== undefined) {
      foundry.utils.setProperty(activity, "visibility.requireMagic", overrideData.requireMagic);
    }

    if (overrideData.data) {
      const data = utils.isFunction(overrideData.data)
        ? overrideData.data()
        : overrideData.data;
      // a target block that states its own `override` already says whether it is the spell's
      if (data.target && !("override" in data.target)) {
        this._ownInheritedTarget(activity, { template: data.target.template?.type, affects: data.target.affects?.type });
      }
      activity = foundry.utils.mergeObject(activity, data);
      if (Array.isArray(activity.behaviors)) {
        // Import emission needs both the import preference and the runtime master switch.
        const allowMacros = RegionBehaviorSettings.add;
        const auraeffectsInstalled = AutoEffects.effectModules().auraeffectsInstalled;
        const ac5eInstalled = AutoEffects.effectModules().ac5eInstalled;
        activity.behaviors = activity.behaviors.filter((behavior: I5eActivityBehavior) => {
          if (behavior.type === "ddbMacro" && !allowMacros) return false;
          if (behavior.ddbimporter?.auraeffectsOnly && !auraeffectsInstalled) return false;
          if (behavior.ddbimporter?.auraeffectsNever && auraeffectsInstalled) return false;
          if (behavior.ddbimporter?.ac5eOnly && !ac5eInstalled) return false;
          if (behavior.ddbimporter?.ac5eNever && ac5eInstalled) return false;
          return true;
        });
        for (const behavior of activity.behaviors) delete behavior.ddbimporter;
      }
    }

    // replaces any display the data merge carried; BehaviorHelper.assignDisplayDefaults later
    // leaves activities that already have one alone
    if (overrideData.display && RegionDisplayProfiles.enabled) {
      const display = typeof overrideData.display === "string" ? { profile: overrideData.display } : overrideData.display;
      const behaviors = (activity.behaviors ?? []).filter((behavior) => behavior.type !== REGION_DISPLAY_BEHAVIOR_TYPE);
      activity.behaviors = [...behaviors, BehaviorHelper.display(display)];
    }

    if (
      activity.type === "transform"
      && activity.transform?.mode === ""
      && Array.isArray(activity.profiles)
    ) {
      await resolveTransformProfileUuids({ profiles: activity.profiles, is2014: this.is2014 ?? false });
    }

    if (overrideData.addSpellUuid) {
      await this._addCompendiumSpellToCastActivity(overrideData.addSpellUuid, activity as I5eCastActivity, {
        // is2024 is always a boolean after load()
        use2024Spells: this.is2024 ?? false,
        anyRules: overrideData.addSpellUuidAnyRules ?? false,
      });
      // a spell cast from a magic item needs no components unless the item says otherwise (DMG)
      const castActivity = activity as I5eCastActivity;
      const isMagicItem = ["weapon", "equipment", "consumable", "tool", "loot", "container"].includes(this.data?.type ?? "");
      if (isMagicItem && (castActivity.spell?.properties ?? []).length === 0) {
        foundry.utils.setProperty(castActivity, "spell.properties", ["vocal", "somatic", "material"]);
      }
    }

    if (overrideData.allowMagical) {
      foundry.utils.setProperty(activity, "restrictions.allowMagical", true);
    }

    if (overrideData.noeffect) {
      foundry.utils.setProperty(activity, "flags.ddbimporter.noeffect", true);
    }

    if (overrideData.namedEffectsOnly) {
      foundry.utils.setProperty(activity, "flags.ddbimporter.namedEffectsOnly", true);
    }

    if (overrideData.func) {
      await overrideData.func({ activity });
    }

    // noConsumeTargets also clears parser targets before an enricher adds its own (addItemConsume,
    // addActivityConsume), so only an activity left with nothing to spend counts as free
    const finalTargets = (foundry.utils.getProperty(activity, "consumption.targets") as I5eConsumptionTarget[] | undefined) ?? [];
    if (overrideData.noConsumeTargets && finalTargets.length === 0) this._markActivityConsumesNothing(activity);

    return activity as I5eActivity;
  }

  /**
   * An unattuned item's magic does not work, but dnd5e only hides its cast activities (it forces
   * requireMagic on those). An activity copied from a DDB action onto an item that requires attunement
   * (DDBItem.requiresAttunement) gets requireMagic, as DDBItemActivity flags the parser's and the
   * hints' own, which dnd5e turns into requireAttunement. It runs before the hint's overrides, which can
   * set it back, and a weapon's attacks stay usable, since an unattuned magic weapon still attacks as
   * a weapon.
   */
  _applyDefaultActivityVisibility(activity: IActivityData): void {
    if (this.enricherType !== "item") return;
    if (activity.type === "attack" && this.data?.type === "weapon") return;
    const parser = this.ddbParser as { requiresAttunement?: boolean } | null | undefined;
    if (!parser?.requiresAttunement) return;
    foundry.utils.setProperty(activity, "visibility.requireMagic", true);
  }

  async applyActivityOverride(activityData: any): Promise<any> {
    this.originalActivity = activityData;
    const activity = this.activity;
    if (!activity) return activityData;

    const result = await this._applyActivityDataOverride(activityData, activity);

    return result;
  }

  createDefaultEffects(): void {
    this.data = AutoEffects.forceDocumentEffect(this.data);
    if ((game as any).modules.get("vision-5e")?.active ?? false) {
      this.data = AutoEffects.addVision5eStub(this.data);
    }
  }

  get _canApplyMidiEffects(): boolean {
    const addAutomationEffects = this.loadedEnricher?.useMidiAutomations ?? false;
    return addAutomationEffects;
  }

  _ensureEffectChanges(effect: I5eEffectData): IActiveEffectChangeData[] {
    effect.system ??= {};
    effect.system.changes ??= [];
    return effect.system.changes;
  }

  async createEffects(): Promise<I5eEffectData[]> {
    const effectHints = this.effects;
    const effects: I5eEffectData[] = [];

    const applyMidiOnlyEffects = this._canApplyMidiEffects;

    // always set item macros and on use macro flags
    const itemMacro = this.itemMacro;
    if (itemMacro && applyMidiOnlyEffects) {
      const type = itemMacro.type ?? itemMacro.macroType;
      const name = itemMacro.name ?? itemMacro.macroName;
      if (type && name) {
        await DDBMacros.setItemMacroFlag(this.data, type, name);
      } else {
        logger.warn(`Item macro hint missing type or name for ${this.name}`, { itemMacro });
      }
    }

    const setMidiOnUseMacroFlag = this.setMidiOnUseMacroFlag;
    if (setMidiOnUseMacroFlag && applyMidiOnlyEffects) {
      DDBMacros.setMidiOnUseMacroFlagV2({
        document: this.data,
        macroType: setMidiOnUseMacroFlag.macroType ?? setMidiOnUseMacroFlag.type,
        macroName: setMidiOnUseMacroFlag.macroName ?? setMidiOnUseMacroFlag.name,
        triggerPoints: setMidiOnUseMacroFlag.triggerPoints,
        functionCall: setMidiOnUseMacroFlag.functionCall,
      });
    }

    for (const effectHint of effectHints ?? []) {
      if (!effectHint) continue;
      if (effectHint.daeNever && AutoEffects.effectModules().daeInstalled) continue;
      if (effectHint.daeOnly && !AutoEffects.effectModules().daeInstalled) continue;
      if (effectHint.ac5eNever && AutoEffects.effectModules().ac5eInstalled) continue;
      if (effectHint.ac5eOnly && !AutoEffects.effectModules().ac5eInstalled) continue;
      if (effectHint.midiNever && AutoEffects.effectModules().midiQolInstalled) continue;
      if (effectHint.midiOnly && !applyMidiOnlyEffects) continue;
      if (effectHint.auraeffectsNever && AutoEffects.effectModules().auraeffectsInstalled) continue;
      if (effectHint.auraeffectsOnly && !AutoEffects.effectModules().auraeffectsInstalled) continue;
      const name = effectHint.name ?? this.name ?? "";
      const effectOptions = effectHint.options ?? {};

      const dataEffects = this.data.effects ?? [];
      let effect: I5eEffectData;
      let useExistingEffect = false;
      if (effectHint.noCreate && dataEffects.length > 0) {
        effect = dataEffects[0];
        if (effectHint.name) effect.name = effectHint.name;
        useExistingEffect = true;
      } else if (effectHint.noCreate && effects.length > 0) {
        effect = effects[effects.length - 1];
        useExistingEffect = true;
      } else if (effectHint.raw) {
        effect = foundry.utils.deepClone(effectHint.raw);
        if (effectHint.name) effect.name = effectHint.name;
      } else {
        switch (effectHint.type ?? this.effectType) {
          case "enchant":
            effect = EnchantmentEffects.EnchantmentEffect(this.data, name, effectOptions);
            if (effectHint.magicalBonus) {
              EnchantmentEffects.addMagicalBonus({
                effect,
                nameAddition: effectHint.magicalBonus.nameAddition,
                // a hint without a bonus only renames and makes magical; stringifying a missing
                // bonus would emit an "undefined" override on system.magicalBonus
                bonus: effectHint.magicalBonus.bonus == null ? null : `${effectHint.magicalBonus.bonus}`,
                bonusMode: effectHint.magicalBonus.mode,
                makeMagical: effectHint.magicalBonus.makeMagical,
              });
            }
            break;
          case "feat":
            effect = AutoEffects.FeatEffect(this.data, name, effectOptions);
            break;
          case "spell":
            effect = AutoEffects.SpellEffect(this.data, name, effectOptions);
            break;
          case "monster":
            effect = AutoEffects.MonsterFeatureEffect(this.data, name, effectOptions);
            break;
          case "item":
            effect = AutoEffects.ItemEffect(this.data, name, effectOptions);
            break;
          case "basic":
          default:
            effect = AutoEffects.BaseEffect(this.data, name, effectOptions);
        }

        // a numeric durationSeconds owns the whole duration and silences description parsing;
        // an explicit null owns only the COUNTED duration ("none"), so the description may still
        // contribute a native turn-edge expiry; undefined lets it contribute both
        if (!effectOptions.durationSeconds) {
          const duration = DDBDescriptions.getDuration(this.data.system.description?.value ?? "", false);
          // a parsed "next turn" sentence (type "special") carries a six-second stand-in for the
          // native expiry it also yields; a hint that declares its own expiry gets neither
          const parsedStandIn = duration.type === "special" && "expiry" in effectOptions;
          if (effectOptions.durationSeconds === undefined && duration.type && duration.seconds && !parsedStandIn) {
            foundry.utils.setProperty(effect, "duration.value", duration.seconds);
            foundry.utils.setProperty(effect, "duration.units", "seconds");
            foundry.utils.setProperty(effect, "duration.expiry", "turnStart");
          }
          // An enricher that declares options.expiry or daeSpecialDurations (either one
          // even as an empty/null value) owns the effect's expiry: description parsing is
          // first-match over the WHOLE spell text, so a rider sentence can stamp the wrong
          // effect (Haste 2024's "until the end of its next turn" lethargy clause would expire
          // the main 1-minute buff at the target's next turn end).
          if (!effectHint.daeSpecialDurations && !("expiry" in effectOptions)) {

            if (duration.expiry) {
              effect = EffectGenerator.applyNativeExpiry(effect, duration.expiry);
            }
          }
        }

      }

      // Presentation options also apply to reused and raw effects, not just newly built ones.
      if (effectOptions.description) effect.description = effectOptions.description;
      if (effectOptions.showIcon !== undefined) effect.showIcon = effectOptions.showIcon;

      if (effectHint.statuses) {
        for (const status of effectHint.statuses) {
          const splitStatus = status.split(":");
          ChangeHelper.addStatusEffectChange({
            effect,
            statusName: splitStatus[0],
            level: splitStatus.length > 1 ? parseInt(splitStatus[1]) : null,
          });
        }
      }

      if (effectHint.changes) {
        const changes = effectHint.changes;
        if (effectHint.changesOverwrite) {
          effect.system ??= {};
          effect.system.changes = changes;
        } else {
          this._ensureEffectChanges(effect).push(...changes);
        }
      }

      if (effectHint.tokenChanges) {
        this._ensureEffectChanges(effect).push(...effectHint.tokenChanges);
      }

      if (effectHint.tokenMagicChanges && AutoEffects.effectModules().tokenMagicInstalled) {
        this._ensureEffectChanges(effect).push(...effectHint.tokenMagicChanges);
      }

      if (effectHint.midiChanges && applyMidiOnlyEffects) {
        this._ensureEffectChanges(effect).push(...effectHint.midiChanges);
      }

      if (effectHint.daeChanges && AutoEffects.effectModules().daeInstalled) {
        this._ensureEffectChanges(effect).push(...effectHint.daeChanges);
      }

      if (effectHint.ac5eChanges && AutoEffects.effectModules().ac5eInstalled) {
        this._ensureEffectChanges(effect).push(...effectHint.ac5eChanges);
      }

      if (effectHint.daeStackable) {
        foundry.utils.setProperty(effect, "flags.dae.stackable", effectHint.daeStackable);
      }

      if (effectHint.daeSpecialDurations) {
        effect = EffectGenerator.applyDaeSpecialDurations(effect, effectHint.daeSpecialDurations);
      }

      // applied last so an explicit native expiry outranks a DAE token on the same hint;
      // a hint's raw `data.duration` still wins over both at the merge below
      if ("expiry" in effectOptions) {
        effect = EffectGenerator.applyNativeExpiry(effect, effectOptions.expiry ?? null);
      }

      if (effectHint.midiProperties && applyMidiOnlyEffects) {
        foundry.utils.setProperty(this.data, "flags.midiProperties", effectHint.midiProperties);
      }

      if (effectHint.activityMatch) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.activityMatch", effectHint.activityMatch);
      }

      if (effectHint.activitiesMatch) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.activitiesMatch", effectHint.activitiesMatch);
      }

      if (effectHint.activityTypesMatch) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.activityTypesMatch", effectHint.activityTypesMatch);
      }

      if (effectHint.activityIdsExclude) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.activityIdsExclude", effectHint.activityIdsExclude);
      }
      if (effectHint.onSave) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.effectOnSave", true);
      }

      if (effectHint.ignoreTransfer) {
        foundry.utils.setProperty(effect, "flags.ddbimporter.ignoreTransfer", effectHint.ignoreTransfer);
      }

      if (effectHint.img) {
        effect.img = effectHint.img;
      }

      if (effectHint.macroChanges && applyMidiOnlyEffects) {
        for (const macroChange of effectHint.macroChanges) {
          this._ensureEffectChanges(effect).push(DDBMacros.generateMacroChange(macroChange));
        }
      }

      if (effectHint.onUseMacroChanges && applyMidiOnlyEffects) {
        for (const macroChange of effectHint.onUseMacroChanges) {
          this._ensureEffectChanges(effect).push(DDBMacros.generateOnUseMacroChange(macroChange));
        }
      }

      if (effectHint.targetUpdateMacroChanges && applyMidiOnlyEffects) {
        for (const macroChange of effectHint.targetUpdateMacroChanges) {
          this._ensureEffectChanges(effect).push(DDBMacros.generateTargetUpdateMacroChange(macroChange));
        }
      }

      if (effectHint.damageBonusMacroChanges && applyMidiOnlyEffects) {
        for (const macroChange of effectHint.damageBonusMacroChanges) {
          this._ensureEffectChanges(effect).push(DDBMacros.generateDamageBonusMacroChange(macroChange));
        }
      }

      if (effectHint.optionalMacroChanges && applyMidiOnlyEffects) {
        for (const macroChange of effectHint.optionalMacroChanges) {
          this._ensureEffectChanges(effect).push(DDBMacros.generateOptionalMacroChange(macroChange));
        }
      }

      if (effectHint.midiOptionalChanges && applyMidiOnlyEffects) {
        for (const midiChange of effectHint.midiOptionalChanges) {
          for (const [key, value] of Object.entries(midiChange.data)) {
            this._ensureEffectChanges(effect).push(
              ChangeHelper.customChange(value, midiChange.priority ?? 5, `flags.midi-qol.optional.${midiChange.name}.${key}`),
            );
          }
        }
      }

      if (effectHint.auraeffects && AutoEffects.effectModules().auraeffectsInstalled) {
        effect.system ??= {};
        foundry.utils.mergeObject(effect.system, effectHint.auraeffects);
        effect.type = "auraeffects.aura" as typeof effect.type;
      }

      if (effectHint.data) {
        effect = foundry.utils.mergeObject(effect, effectHint.data);
      }

      if (effectHint?.func) {
        await effectHint.func({ effect });
      }

      if (effectHint.originReplacement) {
        for (const change of effect.system?.changes ?? []) {
          if (typeof change.value === "string" && change.value.includes("@")) change.replacement = "origin";
        }
      }

      if (effectHint.standalone) {
        effect._id = DDBEffectImporter.standaloneEffectId({
          documentName: this.data.name,
          effectName: effect.name,
          rules: DDBEffectImporter.documentRules(this.data, this.is2014 ?? false),
          key: effectHint.standaloneKey,
        });
        effect.transfer = false;
        // a noCreate standalone hint MOVES the matched embedded effect into the compendium stash
        if (useExistingEffect) {
          const index = this.data.effects?.indexOf(effect) ?? -1;
          if (index >= 0) this.data.effects?.splice(index, 1);
        }
        const standalone = (foundry.utils.getProperty(this.data, "flags.ddbimporter.standaloneEffects") ?? []) as I5eEffectData[];
        standalone.push(effect);
        foundry.utils.setProperty(this.data, "flags.ddbimporter.standaloneEffects", standalone);
        continue;
      }

      const description = this.data.system.description;
      if (effectHint.descriptionHint && effectHint.type === "enchant" && description) {
        description.value = `${description.value}
  <br>
  <section class="secret">
  <i>This feature provides an enchantment to help provide it's functionality.</i>
  </section>`;
      }

      const noReactionsMarkers = applyMidiOnlyEffects ? MidiEffects.addNoReactionsMarkers([effect]).slice(1) : [];
      if (!useExistingEffect) effects.push(effect);
      effects.push(...noReactionsMarkers);
    }

    const trackingEffect = this._trackingEffect();
    if (trackingEffect) effects.push(trackingEffect);

    if ((effectHints ?? []).length === 0 && !trackingEffect) return effects;

    AutoEffects.forceDocumentEffect(this.data);

    return effects;
  }

  /**
   * The activities that spend this item's own uses, before `_spendOwnQuantity` turns them into
   * material targets.
   */
  _activitiesSpendingOwnUses(): [string, I5eActivityBase][] {
    const activities = (foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivityBase>;
    return Object.entries(activities).filter(([, activity]) => (activity.consumption?.targets ?? [])
      .some((target) => target.type === "itemUses" && (!target.target || target.target === this.data._id)));
  }

  /**
   * Whether this document will be kept at quantity 0 once spent: an enricher asked for it, or it is
   * a single-use consumable that places region behaviors (`_keepRegionPlacingDocument`).
   */
  _keepsSpentConsumable(): boolean {
    if (this.override?.spendOwnQuantity) return true;
    if (foundry.utils.getProperty(this.data, "system.uses.autoDestroy") !== true) return false;
    if (!this._isSingleUseConsumable()) return false;
    const activities = Object.values((foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivityBase>);
    return activities.some((activity) =>
      (activity.behaviors ?? []).some((behavior) => behavior.type !== REGION_DISPLAY_BEHAVIOR_TYPE));
  }

  /**
   * A consumable kept for its follow-up activities lasts beyond the drink or throw, so the activity
   * that spends it applies a plain effect named for the item, lasting as long as that activity, for
   * the drinker or target to track it by. The shared linker places it: every activity that does not
   * spend the item is excluded, as is one that places region behaviors (the region shows how long it
   * lasts) or enchants, and `_pruneTrackingEffect` drops it after linking wherever the spending
   * activity already applies an effect of its own.
   */
  _trackingEffect(): I5eEffectData | null {
    if (this.data.type !== "consumable") return null;
    if (!(this.override?.trackingEffect ?? this._keepsSpentConsumable())) return null;
    // an enchant activity would offer it as one more enchantment profile
    const spending = this._activitiesSpendingOwnUses().filter(([, activity]) => activity.type !== "enchant"
      && !(activity.behaviors ?? []).some((behavior) => behavior.type !== REGION_DISPLAY_BEHAVIOR_TYPE));
    if (spending.length === 0) return null;
    const activities = (foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivityBase>;
    const spendingIds = new Set(spending.map(([id]) => id));
    const effect = AutoEffects.ItemEffect(this.data, this.data.name, {
      transfer: false,
      durationSeconds: null,
      description: `<p>Tracks ${this.data.name} after it is used. See the item for what it does and when it ends.</p>`,
    }) as I5eEffectData;
    const duration = spending[0][1].duration as { value?: string | number | null; units?: string | null } | undefined;
    const { value, units } = AutoEffects.toEffectDuration(duration?.value, duration?.units);
    if (value !== null && units) {
      foundry.utils.setProperty(effect, "duration.value", value);
      foundry.utils.setProperty(effect, "duration.units", units);
      foundry.utils.setProperty(effect, "duration.expiry", "turnStart");
    }
    foundry.utils.setProperty(effect, "flags.ddbimporter.trackingEffect", true);
    foundry.utils.setProperty(effect, "flags.ddbimporter.activityIdsExclude",
      Object.keys(activities).filter((id) => !spendingIds.has(id)));
    return effect;
  }

  /**
   * Remove the tracking effect from every activity that links another effect too, and drop it from
   * the document once nothing links it.
   */
  _pruneTrackingEffect(): void {
    const effects = this.data.effects ?? [];
    const tracker = effects.find((effect) => foundry.utils.getProperty(effect, "flags.ddbimporter.trackingEffect") === true);
    if (!tracker) return;
    const activities = Object.values((foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivityBase>);
    let linked = false;
    for (const activity of activities) {
      const links = activity.effects ?? [];
      if (!links.some((link) => tracker._id && link._id === tracker._id)) continue;
      if (links.length > 1) {
        activity.effects = links.filter((link) => link._id !== tracker._id);
      } else {
        linked = true;
      }
    }
    if (!linked) this.data.effects = effects.filter((effect) => effect !== tracker);
  }

  async addDocumentAdvancements(advancementsOverride: I5eAdvancement[] | null = null): Promise<IEnricherItems> {
    const additionalAdvancements = advancementsOverride ?? this.additionalAdvancements;

    if (!additionalAdvancements) return this.data;
    const advancements = additionalAdvancements.flat();
    if (advancements.length === 0) return this.data;
    if (!("advancement" in this.data.system)) return this.data;
    // an item stub can carry the array form, which dnd5e migrates to an id-keyed object; string
    // keys written onto the array would be dropped the next time the data is cloned
    const existing: unknown = this.data.system.advancement;
    const target: Record<string, I5eAdvancement> = Array.isArray(existing)
      ? Object.fromEntries(existing
        .filter((advancement) => advancement?._id)
        .map((advancement) => [advancement._id, advancement]))
      : (existing as Record<string, I5eAdvancement> | null | undefined) ?? {};

    for (const advancement of advancements) {
      if (!advancement._id) {
        logger.warn(`Advancement missing _id for ${this.name}`, { advancement });
        continue;
      }
      target[advancement._id] = advancement;
    }
    this.data.system.advancement = target;
    return this.data;
  }

  /**
   * A consumable that destroys itself on its last use is gone before dnd5e's createRegion hook
   * looks its activity up by uuid: the region it placed gets no behaviors at all, and a save the
   * region should fire later can never be found. A document that places region behaviors has to
   * outlive the region, so it keeps itself at zero uses. A region display is read before the
   * region exists and creates no behavior, so it alone does not count.
   */
  _keepRegionPlacingDocument(): void {
    if (foundry.utils.getProperty(this.data, "system.uses.autoDestroy") !== true) return;
    const activities = Object.values((foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivityBase>);
    const placesBehaviors = activities.some((activity) =>
      (activity.behaviors ?? []).some((behavior) => behavior.type !== REGION_DISPLAY_BEHAVIOR_TYPE));
    if (!placesBehaviors) return;
    if (this._isSingleUseConsumable()) {
      this._spendOwnQuantity();
    } else {
      foundry.utils.setProperty(this.data, "system.uses.autoDestroy", false);
    }
  }

  /**
   * A consumable with one use per item, the shape `_spendOwnQuantity` can convert. Wondrous items and
   * trinkets are left out: they default to keeping a spent use rather than destroying themselves.
   */
  _isSingleUseConsumable(): boolean {
    if (this.data.type !== "consumable") return false;
    const system = this.data.system as { type?: { value?: string }; uses?: { max?: string | number | null } };
    if (["wondrous", "trinket"].includes(system.type?.value ?? "")) return false;
    return `${system.uses?.max ?? ""}` === "1";
  }

  /**
   * Make a consumable spend one of its stack's quantity instead of its use, and stay on the sheet at
   * quantity 0 so its other activities outlive the last dose. dnd5e only takes one from a stack (and
   * resets the uses) when auto destroy is on, so a single-use item that keeps itself would spend its
   * use once and then refuse the rest of the stack.
   *
   * Every activity spending this item's own uses spends a `material` target instead. That target has
   * to name an item on the actor, and the id changes when the item moves from a compendium to an
   * actor, so it names the item's identifier, which dnd5e re-links to the actor's copy when the
   * activity is prepared. Two separate stacks of one item share the identifier and dnd5e re-links it
   * to the first, so each converted activity is flagged `ownMaterial` and
   * `hooks/init/ownMaterialConsumption.ts` binds its target to the stack it belongs to.
   */
  _spendOwnQuantity(): void {
    const system = this.data.system as { uses?: I5eConsumableUses; activities?: Record<string, I5eActivityBase> };
    if (!system.uses) return;
    const identifier = this.loadedEnricher?.documentIdentifier
      ?? utils.referenceNameString(`${this.ddbParser?.originalName ?? this.data.name}`.toLowerCase());
    for (const activity of Object.values(system.activities ?? {})) {
      const consumption = activity.consumption;
      if (!consumption?.targets) continue;
      let converted = false;
      consumption.targets = consumption.targets.map((target) => {
        if (target.type !== "itemUses" || (target.target && target.target !== this.data._id)) return target;
        converted = true;
        return { type: "material", target: identifier, value: target.value, scaling: target.scaling };
      });
      if (converted) foundry.utils.setProperty(activity, "flags.ddbimporter.ownMaterial", true);
    }
    system.uses = { ...system.uses, spent: null, max: "", recovery: [], autoDestroy: false };
  }

  async addDocumentOverride(): Promise<IEnricherItems> {
    this._pruneTrackingEffect();
    this._keepRegionPlacingDocument();
    const override = this.override;

    if (!override) return this.data;
    if (override.removeDamage && "damage" in this.data.system) {
      this.data.system.damage.base = {
        number: null,
        denomination: null,
        bonus: "",
        types: [],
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
    }

    if (override.replaceActivityUses) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.replaceActivityUses", true);
    }

    if (override.rangeSelf) {
      foundry.utils.setProperty(this.data.system, "range", {
        value: null,
        units: "self",
        special: "",
      });
    }

    if (override.noTemplate) {
      foundry.utils.setProperty(this.data.system, "target.template", {
        count: "",
        contiguous: false,
        type: "",
        size: "",
        width: "",
        height: "",
        units: "ft",
      });
    }

    if (override.retainResourceConsumption) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.retainResourceConsumption", true);
    }

    if (override.ignoredConsumptionActivities) {
      // union, since free activities may already be recorded here by name
      const current = (foundry.utils.getProperty(this.data, "flags.ddbimporter.ignoredConsumptionActivities") as string[] | undefined) ?? [];
      foundry.utils.setProperty(this.data, "flags.ddbimporter.ignoredConsumptionActivities", [...new Set([...current, ...override.ignoredConsumptionActivities])]);
    }

    if (override.noConsumeTargetActivities && "activities" in this.data.system) {
      const awaitingUses = foundry.utils.getProperty(this.ddbParser ?? {}, "_activitiesAwaitingUses") as Set<string> | undefined;
      for (const [id, activity] of Object.entries(this.data.system.activities)) {
        if (!override.noConsumeTargetActivities.includes(activity.name ?? "")) continue;
        foundry.utils.setProperty(activity, "consumption.targets", []);
        awaitingUses?.delete(id);
        this._markActivityConsumesNothing(activity);
      }
    }

    // document level reaction flags set the Midi reaction condition on every reaction activity
    // without one of its own; Midi offers a reaction with no condition whenever its owner is hit
    const reactionCondition = override.midiManualReaction
      ? "false"
      : override.midiDamageReaction ? `reaction == 'isDamaged'` : null;
    if (reactionCondition && AutoEffects.effectModules().midiQolInstalled && "activities" in this.data.system) {
      for (const activity of Object.values(this.data.system.activities)) {
        if (activity.activation?.type !== "reaction" || activity.useConditionText) continue;
        activity.useConditionText = reactionCondition;
      }
    }

    if (override.retainOriginalConsumption) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.retainOriginalConsumption", true);
    }

    if (override.retainChildUses) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.retainChildUses", true);
    }

    if (override.retainUseSpent) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.retainUseSpent", true);
    }

    if (override.retainActivityUseSpent) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.retainActivityUseSpent", override.retainActivityUseSpent);
    }

    // an override carrying no data must not wipe the uses the parser generated
    if (override.uses && !foundry.utils.isEmpty(override.uses)) {
      foundry.utils.setProperty(this.data, "system.uses", override.uses);
    }

    if (override.spendOwnQuantity) this._spendOwnQuantity();

    if (override.data) this.data = foundry.utils.mergeObject(this.data, override.data);

    const documentDescription = this.data.system.description;
    if (override.descriptionSuffix && documentDescription) {
      documentDescription.value += override.descriptionSuffix;
      if (documentDescription.chat !== "") documentDescription.chat += override.descriptionSuffix;
    }

    if (override.ddbMacroDescription && documentDescription) {
      const description = this.ddbMacroDescription;
      documentDescription.value += description;
      if (documentDescription.chat !== "") documentDescription.chat += description;
    }

    if (override?.func) {
      await override.func({
        enricher: this,
      });
    }

    return this.data;
  }

  _getActivityDataFromDDBParent(activityHint: IDDBAdditionalActivity, i: number, ddbParent: TDDBParsers): IActivityDataStructure {
    const emptyResult: IActivityDataStructure = {
      activities: {},
      effects: [],
      advancements: [],
    };
    const ActivityGenerator = this.activityGenerator;
    if (!ActivityGenerator) {
      logger.warn(`No activity generator available building additional activity for ${this.name}`, { activityHint });
      return emptyResult;
    }
    const activationData = foundry.utils.mergeObject({
      nameIdPrefix: "add",
      nameIdPostfix: `${i}`,
      ddbParent: ddbParent,
    }, activityHint.init);
    activationData.ddbParent = ddbParent;
    const activity = new ActivityGenerator(activationData);
    activity.build(activityHint.build);

    if (activityHint.id) activity.data._id = activityHint.id;

    const activityId = activity.data._id;
    if (!activityId) {
      logger.warn(`Generated activity missing _id for ${this.name}`, { activityHint });
      return emptyResult;
    }

    return {
      activities: {
        [activityId]: activity.data,
      },
      effects: [],
      advancements: [],
    };
  }

  async _getActivityDataFromAction({
    name,
    type,
    isAttack = null,
    rename = null,
    id = null,
    activityKeysLimited = [],
  }: IDDBActivityAction, y: number): Promise<IActivityDataStructure> {
    const result: IActivityDataStructure = {
      activities: {},
      effects: [],
      advancements: [],
    };
    const ddbCharacter = foundry.utils.getProperty(this.ddbParser, "ddbCharacter") as DDBCharacter | undefined;
    if (!ddbCharacter) return result;
    const actions = this._getActivityActions({ name, type });
    if (actions.length === 0) {
      // The enricher asked for an activity DDB did not ship. Either the action hangs off a
      // builder toggle the character has switched off, or DDB renamed it - both leave the
      // feature quietly short an activity, so hardcode the activity rather than name an action.
      logger.warn(`No "${name}" ${type} action found for ${this.ddbParser.originalName}, the activity it would have built is missing`, {
        name,
        type,
        this: this,
      });
      return result;
    }
    const actionFeatures = await Promise.all(actions.map(async (action) => {
      const feature = await ddbCharacter._characterFeatureFactory.getFeatureFromAction({
        action,
        isAttack,
        manager: this.manager,
        extraFlags: foundry.utils.getProperty(this.ddbParser, "extraFlags") as IItemFlagConfig | undefined,
      });
      return feature;
    }));

    const keysLimited = activityKeysLimited ?? [];
    result.freeActivityIds = [];
    let i = 0;
    for (const feature of actionFeatures) {
      if (!("activities" in feature.system)) continue;
      const freeIds = (foundry.utils.getProperty(feature, "flags.ddbimporter.ignoredConsumptionActivityIds") as string[] | undefined) ?? [];
      const freeNames = (foundry.utils.getProperty(feature, "flags.ddbimporter.ignoredConsumptionActivities") as string[] | undefined) ?? [];
      const renamedKeys = new Map<string, string>();
      for (const activityKey of (Object.keys(feature.system.activities))) {
        if (keysLimited.length > 0 && !keysLimited.includes(activityKey)) continue;
        // slice enough of the original key to keep a valid 16 character id; the suffix climbs until
        // the key is free (an action with several activities claims consecutive suffixes)
        const buildKey = (suffix: number): string => `${activityKey.slice(0, -(2 + String(suffix).length))}Ne${suffix}`;
        let suffix = y + i;
        let newKey = id ?? buildKey(suffix);
        while (result.activities[newKey] || foundry.utils.hasProperty(this.data, `system.activities.${newKey}`)) {
          suffix++;
          newKey = buildKey(suffix);
        }
        const sourceActivity = feature.system.activities[activityKey];
        if (freeIds.includes(activityKey) || freeNames.includes(sourceActivity.name ?? "")) result.freeActivityIds.push(`${newKey}`);
        result.activities[newKey] = foundry.utils.deepClone(sourceActivity);
        result.activities[newKey]._id = `${newKey}`;
        renamedKeys.set(activityKey, `${newKey}`);
        if (rename) {
          foundry.utils.setProperty(result.activities[newKey], "name", (rename[i] ?? ""));
        } else if (!result.activities[newKey].name) {
          const activityName = name.includes(`:`)
            ? name.split(`:`).pop()!.trim()
            : name;
          result.activities[newKey].name = activityName;
        }
      }
      const clonedEffects = foundry.utils.deepClone(feature.effects ?? []);
      DDBEnricherFactoryMixin.remapActivityRiders({
        activities: Object.fromEntries([...renamedKeys.values()].map((key) => [key, result.activities[key]])),
        effects: clonedEffects,
      }, renamedKeys);
      result.effects.push(...clonedEffects);
      result.advancements.push(...(foundry.utils.deepClone(Object.values(feature.system.advancement ?? {}))));
      i++;
    };
    this.customActionFeatures[name] = actionFeatures;
    logger.debug(`Additional Activities from Action ${name}`, { result });
    return result;

  }

  _getActivityActions({ name, type }: { name: string; type: IActionTypes }): IDDBAction[] {
    const ddbCharacter = foundry.utils.getProperty(this.ddbParser, "ddbCharacter") as DDBCharacter | undefined;
    return ddbCharacter?._characterFeatureFactory.getActions({ name, type }) ?? [];
  }

  async _addActivityHintAdditionalActivities(ddbParent: TDDBParsers): Promise<void> {
    const additionalActivityHints = this.additionalActivities;

    if (!additionalActivityHints) return;
    if (!this.activityGenerator) return;
    if (!("activities" in this.data.system)) return;

    let i = Object.keys(this.data.system.activities).length ?? 0 + 1;
    for (const activityHint of additionalActivityHints) {
      const actionActivity = foundry.utils.getProperty(activityHint, "action") as IDDBActivityAction | undefined;
      let freeActivityIds: string[] = [];
      const duplicate = foundry.utils.getProperty(activityHint, "duplicate") as boolean | undefined ?? false;
      const _id = foundry.utils.getProperty(activityHint, "id") as string | undefined;
      const activityData: IActivityDataStructure = {
        activities: {},
        effects: [],
        advancements: [],
      };

      if (duplicate) {
        const key = Object.keys(this.data.system.activities)[0];
        const activityClone = foundry.utils.deepClone(this.data.system.activities[key]) as I5eActivity;
        const base = activityClone._id?.slice(0, -3) ?? "";
        let cloneId = _id ?? `${base}clo`;
        // later duplicates of the same activity would otherwise overwrite the first clone
        for (let n = 2; !_id && cloneId in this.data.system.activities; n++) {
          cloneId = `${base}c${`${n}`.padStart(2, "0")}`;
        }
        activityClone._id = cloneId;
        activityData.activities[activityClone._id] = activityClone;
      } else if (actionActivity) {
        logger.debug(`Building activity from action ${actionActivity.name}`, { actionActivity, i });
        const result = await this._getActivityDataFromAction(actionActivity, i);
        activityData.activities = result.activities;
        activityData.effects = result.effects;
        activityData.advancements = result.advancements;
        freeActivityIds = result.freeActivityIds ?? [];
      } else {
        const result = this._getActivityDataFromDDBParent(activityHint, i, ddbParent);
        activityData.activities = result.activities;
        activityData.effects = result.effects;
        activityData.advancements = result.advancements;
      }

      for (let activity of Object.values(activityData.activities) as any[]) {
        // read before the overrides, which can rename the activity's id
        const consumesNothing = freeActivityIds.includes(activity._id);
        if (actionActivity) this._applyDefaultActivityVisibility(activity);
        if (activityHint.overrides) {
          this.originalActivity = activity;
          activity = await this._applyActivityDataOverride(activity, activityHint.overrides);
        } else if (!actionActivity) {
          // Snippet handling only - the full override pipeline has
          // activity-keyed branches (summon midiProperties, transform profile
          // resolution) that must not start firing for hint-built activities.
          this._applyActivitySnippet(activity, {});
        }
        // an activity the action's enricher made free stays free, even when the hint's overrides
        // add consumption for the action's other activities (Channel Divinity options add
        // addItemConsume); without the ignore flag, post-import linking charges an empty target list
        if (consumesNothing) {
          foundry.utils.setProperty(activity, "consumption.targets", []);
          this._markActivityConsumesNothing(activity);
        }

        this.data.system.activities[(activity as any)._id] = activity;
        i++;
      }
      if (activityData.effects) {
        this.data.effects ??= [];
        this.data.effects.push(...activityData.effects);
      }
      if (activityData.advancements) {
        this.addDocumentAdvancements(activityData.advancements);
      }
    }
  }

  _addDefaultActionMatchedActivities(): void {
    foundry.utils.setProperty(this.data, "flags.ddbimporter.defaultAdditionalActivities", {
      enabled: true,
      data: {},
    });
    let i = 0;
    for (const [name, features] of Object.entries(this.defaultActionFeatures) as [string, any[]][]) {
      let y = 0;
      for (const feature of features) {
        const nameData: Record<string, string[]> = {};
        const activityData: IActivityDataStructure = {
          activities: {},
          effects: [],
          advancements: [],
          nameData,
        };

        const activityKeys = Object.keys(feature.system.activities);
        const activityCount = activityKeys.length;
        const featureName = foundry.utils.getProperty(feature, "flags.ddbimporter.originalName") ?? feature.name;

        logger.debug(`Processing out ${activityCount} default additional activities for ${name}`, {
          feature,
          i,
          y,
          name,
          activityKeys,
          featureName,
        });

        const damageBase = foundry.utils.getProperty(this.data, "system.damage.base") as I5eDamagePart | undefined;
        if (feature.type === "weapon" && this.data.type === "weapon"
          && damageBase
          && !damageBase.bonus
          && !damageBase.number
          && !damageBase.denomination
          && !damageBase.custom?.enabled
        ) {
          foundry.utils.setProperty(this.data, "system.damage.base", foundry.utils.deepClone(feature.system.damage.base));
        }

        // activities the action feature's enricher made free stay free under their new ids here
        const freeIds = (foundry.utils.getProperty(feature, "flags.ddbimporter.ignoredConsumptionActivityIds") as string[] | undefined) ?? [];
        const freeNames = (foundry.utils.getProperty(feature, "flags.ddbimporter.ignoredConsumptionActivities") as string[] | undefined) ?? [];

        const renamedKeys = new Map<string, string>();
        for (const activityKey of activityKeys) {
          // slice enough of the original key to keep a valid 16 character id
          const buildKey = (suffix: number): string => `${activityKey.slice(0, -(2 + String(suffix).length))}Ne${suffix}`;
          let suffix = y + i;
          let newKey = buildKey(suffix);
          while (activityData.activities[newKey] || foundry.utils.hasProperty(this.data, `system.activities.${newKey}`)) {
            suffix++;
            newKey = buildKey(suffix);
          }
          activityData.activities[newKey] = foundry.utils.deepClone(feature.system.activities[activityKey]);
          activityData.activities[newKey]._id = `${newKey}`;
          this._applyDefaultActivityVisibility(activityData.activities[newKey]);
          renamedKeys.set(activityKey, newKey);
          if (freeIds.includes(activityKey) || freeNames.includes(feature.system.activities[activityKey].name ?? "")) {
            this._markActivityConsumesNothing(activityData.activities[newKey]);
          }

          const activityName = activityData.activities[newKey].name;
          if (!activityName || activityName === "") {
            if (activityCount === 1) {
              activityData.activities[newKey].name = featureName;
            } else {
              activityData.activities[newKey].name = `${featureName} (${utils.capitalize(activityData.activities[newKey].type ?? "")})`;
            }
          }
          // one copy per choice option (munched feats): the option tells the activities apart
          const optionLabel = foundry.utils.getProperty(feature, "flags.ddbimporter.choiceOptionLabel") as string | undefined;
          const optionActivityName = activityData.activities[newKey].name ?? featureName;
          if (optionLabel && !optionActivityName.endsWith(`(${optionLabel})`)) {
            activityData.activities[newKey].name = `${optionActivityName} (${optionLabel})`;
          }
          nameData[newKey] = Array.from(new Set([featureName, activityData.activities[newKey].name]));
        }
        const clonedEffects = foundry.utils.deepClone(feature.effects);
        DDBEnricherFactoryMixin.remapActivityRiders({ activities: activityData.activities, effects: clonedEffects }, renamedKeys);
        activityData.effects.push(...clonedEffects);
        DDBEffectImporter.mergeStandaloneEffects(this.data, feature);

        // the cloned activities can carry named itemUses targets; the consumption
        // link pass only visits documents with this flag, and the action document
        // that owned it is discarded once its activities are absorbed here
        if (foundry.utils.getProperty(feature, "flags.ddbimporter.replaceActivityUses")) {
          foundry.utils.setProperty(this.data, "flags.ddbimporter.replaceActivityUses", true);
        }

        if (feature.system.advancement) {
          activityData.advancements.push(...(foundry.utils.deepClone(Object.values(feature.system.advancement)) as I5eAdvancement[]));
        }

        // console.warn(`Final activity map`,{
        //   activityData
        // })

        if ("activities" in this.data.system) {
          for (const activity of Object.values(activityData.activities)) {
            if (!activity._id) continue;
            this.data.system.activities[activity._id] = activity;
            i++;
          }
        }
        if (activityData.effects) {
          this.data.effects ??= [];
          this.data.effects.push(...activityData.effects);
        }
        if (activityData.advancements) {
          this.addDocumentAdvancements(activityData.advancements);
        }

        this.data.effects = (this.data.effects ?? []).filter((v: any, i: number, a: any[]) => {
          if (v.name.startsWith("Status:")) {
            return a.findIndex((t) =>
              t.name.startsWith("Status:")
              && t.name === v.name
              && !t.flags?.ddbimporter?.activitiesMatch
              && !t.flags?.ddbimporter?.activityTypesMatch
              && !t.flags?.ddbimporter?.activityMatch) === i;
          }
          return true;
        });
        // activities cloned from the action documents can link a Status effect
        // the filter above just dropped; retarget those links to the surviving
        // same-named effect so they do not dangle
        if ("activities" in this.data.system) {
          const survivorIdByName = new Map<string, string>();
          const survivingIds = new Set<string>();
          for (const effect of this.data.effects) {
            if (!effect._id) continue;
            survivingIds.add(effect._id);
            if (effect.name?.startsWith("Status:") && !survivorIdByName.has(effect.name)) {
              survivorIdByName.set(effect.name, effect._id);
            }
          }
          for (const droppedEffect of activityData.effects) {
            if (!droppedEffect._id || !droppedEffect.name || survivingIds.has(droppedEffect._id)) continue;
            const survivorId = survivorIdByName.get(droppedEffect.name);
            if (!survivorId) continue;
            for (const activity of Object.values(this.data.system.activities)) {
              for (const link of activity.effects ?? []) {
                if (link._id === droppedEffect._id) link._id = survivorId;
              }
            }
          }
        }
        y++;

        for (const effect of activityData.effects) {
          logger.debug(`Adding default additional activity effect for ${name}`, {
            effect,
            this: this,
          });
          const existingEffect = this.data.effects.find((e) => e.name === effect.name && e.name?.startsWith("Status:"));
          if (existingEffect && effect._id && !existingEffect._id) {
            existingEffect._id = effect._id;
          }
        }

        foundry.utils.setProperty(this.data, "flags.ddbimporter.defaultAdditionalActivities.data", {
          featureName,
          activityCount,
          activityKeys: Object.keys(activityData.activities),
          nameMap: activityData.nameData,
        });

      }
    }
  }

  async addAdditionalActivities(ddbParent: TDDBParsers): Promise<void> {
    const useDefaultActivities = this.useDefaultAdditionalActivities;
    const addToDefaultAdditionalActivities = this.addToDefaultAdditionalActivities;

    logger.debug(`Starting additional activities add for ${this.ddbParser.originalName}`, {
      useDefaultActivities,
      addToDefaultAdditionalActivities,
      this: this,
      ddbParent,
    });

    if (useDefaultActivities) {
      logger.debug(`Adding default additional activities for ${this.ddbParser.originalName}`);
      this._addDefaultActionMatchedActivities();
      logger.debug(`Complete adding default additional activities for ${this.ddbParser.originalName}`, {
        this: this,
        data: foundry.utils.deepClone(this.data),
      });
    }

    if (!useDefaultActivities || addToDefaultAdditionalActivities) {
      logger.debug(`Adding custom additional activities for ${this.ddbParser.originalName}`);
      await this._addActivityHintAdditionalActivities(ddbParent);
    }
  }

  findActionParentFromFeat(): IDDBFeat | null {
    if (this.isCustomAction) return null;
    if (!this.ddbParser.isAction) return null;

    const componentId = this.ddbParser.ddbDefinition.componentId;
    const componentTypeId = foundry.utils.getProperty(this.ddbParser.ddbDefinition, "componentTypeId") as number;
    const feats = foundry.utils.getProperty(this.ddbParser, "ddbCharacter.source.ddb.character.feats") as IDDBFeat[] ?? [];

    const feat = feats.find((f) =>
      f.definition.id === componentId
      && f.definition.entityTypeId === componentTypeId,
    );

    if (feat) return feat;

    return null;
  }

  findActionParent(type: string): IDDBFeat | null {
    if (type === "feat" || this.enricherType === "feat") return this.findActionParentFromFeat();
    return null;
  }

  getFeatureActionsName({ type = null }: { type?: IActionTypes | null } = {}): IDDBFeatureActionMatches {
    const results: IDDBFeatureActionMatches = {
      all: [],
      name: [],
      id: [],
      options: [],
      choices: [],
    };

    if (!this.ddbParser?.ddbDefinition) return results;

    const name = this.ddbParser.ddbDefinition.name;
    const id = this.ddbParser.ddbDefinition.id;
    const entityTypeId = foundry.utils.getProperty(this.ddbParser.ddbDefinition, "entityTypeId") as number;
    const derivedType = (type ?? this.ddbActionType ?? this.enricherType) as IActionTypes;

    const actions: IDDBActions = foundry.utils.getProperty(this.ddbParser, "ddbData.character.actions") as IDDBActions;

    if (!actions?.[derivedType]) return results;

    // When building a specific choice/option feature, restrict action matching to actions
    // belonging to THIS option, not sibling options sharing the parent feature id.
    const currentChoice = (foundry.utils.getProperty(this, "ddbParser._currentChoice") ?? null) as IDDBChoiceResult | null;
    const currentChoiceOptionId = currentChoice
      ? (currentChoice.id ?? currentChoice.optionId ?? null)
      : null;

    const nameMatches = this.ddbParser.ddbData.character.actions[derivedType].filter((action) =>
      action.name === name
      && action.componentId === id
      && action.componentTypeId === entityTypeId,
    );

    results.name = nameMatches;

    const idMatches = this.ddbParser.ddbData.character.actions[derivedType].filter((action) =>
      !nameMatches.some((m) => m.id === action.id)
      && action.componentId === id
      && action.componentTypeId === entityTypeId,
    );
    results.id = idMatches;

    const optionMatches = this.ddbParser.ddbData.character.actions[derivedType].filter((action) => {
      const actionComponentId = foundry.utils.getProperty(action, "flags.ddbimporter.componentId");
      const actionComponentTypeId = foundry.utils.getProperty(action, "flags.ddbimporter.componentTypeId");

      const optionMatch = (this.ddbParser.ddbData.character.options[derivedType] ?? []).find((option) =>
        option.definition.id === actionComponentId
        && option.definition.entityTypeId === actionComponentTypeId,
      );

      return optionMatch
        && (currentChoiceOptionId === null || action.componentId === currentChoiceOptionId)
        && !nameMatches.some((m) => m.id === action.id)
        && !idMatches.some((m) => m.id === action.id)
        && optionMatch.componentId === id
        && optionMatch.componentTypeId === entityTypeId;
    });

    results.options = optionMatches;

    // a lineage trait's picked lineage is a document of its own (SpeciesLineage) that takes its
    // actions (the Rock Gnome's clockwork device), so the trait does not repeat them
    const lineageParent = currentChoice === null && derivedType === "race"
      && SpeciesLineage.isChoiceTrait(name, this.ddbParser.ddbCharacter?._ddbRace);
    if (this.ddbParser.ddbFeature && !lineageParent) {
      const choices = DDBDataUtils.getChoices({
        ddb: this.ddbParser.ddbData,
        type: derivedType,
        feat: this.ddbParser.ddbFeature,
        selectionOnly: true,
      });

      // console.warn(`CHOICES`, {
      //   choices,
      //   this: this,
      // });

      const choiceMatches = this.ddbParser.ddbData.character.actions[derivedType].filter((action) => {
        const choiceMatch = choices.some((choice) => choice.id === action.componentId);

        return choiceMatch
          && (currentChoiceOptionId === null || action.componentId === currentChoiceOptionId)
          && !nameMatches.some((m) => m.id === action.id)
          && !idMatches.some((m) => m.id === action.id)
          && !optionMatches.some((m) => m.id === action.id);
      });

      results.choices = choiceMatches;
    }

    results.all = [...nameMatches, ...idMatches, ...optionMatches, ...results.choices];

    // console.warn(`Action match results ${name} (${derivedType})`, results);

    return results;

  }

  /**
   * DDB action names carry curly apostrophes; enrichers list them straight, so
   * compare both through nameString rather than raw.
   */
  _matchesBuiltFeatureFilter(actionName: string): boolean {
    const filters = this.builtFeaturesFromActionFilters as string[];
    if (filters.length === 0) return true;
    return filters.some((filter) => utils.nameString(filter) === utils.nameString(actionName));
  }

  async _buildFeaturesFromAction({ name, type, isAttack = null, id = null }: { name: string; type: IActionTypes; isAttack?: boolean | null; id?: string | number | null }): Promise<T5eFeatureMixinDataTypes[]> {
    const ddbCharacter = this.ddbParser?.ddbCharacter;
    if (!ddbCharacter) return [];
    const f = this._getActivityActions({ name, type })
      .filter((action) => this._matchesBuiltFeatureFilter(action.name));
    const actions = f
      .filter((action) => !id
        || type === "class"
        || String(action.id) === String(id),
      );

    if (f.length !== actions.length) {
      logger.warn(`Filtered actions from ${f.length} to ${actions.length} for ${name} (${type}) do not match`, {
        f,
        actions,
        this: this,
        name,
        type,
        id,
      });
    }
    logger.debug(`Built Actions from Action "${name}" for ${this.ddbParser.originalName}`, { actions, this: this });
    if (actions.length === 0) return [];
    const actionFeatures = await Promise.all(actions.map(async (action) => {
      const generatedActionFeature = await ddbCharacter._characterFeatureFactory.getFeatureFromAction({
        action,
        isAttack,
        manager: this.manager,
        extraFlags: this.ddbParser.extraFlags,
        // usesOnActivity: true,
        // usesOnActivity: action.length > 1,
      });

      const actionFeatureName = foundry.utils.getProperty(generatedActionFeature, "flags.ddbimporter.originalName") ?? generatedActionFeature.name;
      if (this.ddbParser.originalName === actionFeatureName) {
        // DDB can ship several actions with the feature's own name (Psychic Blades' Action and
        // Bonus Action attacks). Only the match's uses are read, so the first match is kept unless a
        // later one has uses it lacks; differing uses are the only conflict worth reporting.
        const previous = this.activityNameMatchFeature;
        const previousUses = foundry.utils.getProperty(previous ?? {}, "system.uses");
        const uses = foundry.utils.getProperty(generatedActionFeature, "system.uses");
        if (!previous) {
          this.activityNameMatchFeature = generatedActionFeature;
        } else if (!foundry.utils.getProperty(previous, "system.uses.max") && foundry.utils.getProperty(generatedActionFeature, "system.uses.max")) {
          this.activityNameMatchFeature = generatedActionFeature;
        } else if (foundry.utils.getProperty(generatedActionFeature, "system.uses.max")
          && JSON.stringify(previousUses) !== JSON.stringify(uses)) {
          logger.warn(`Activity Name Match for ${this.ddbParser.originalName} already set with different uses, keeping the first`, {
            this: this,
            generatedActionFeature,
            previous: foundry.utils.deepClone(previous),
          });
        }
      }

      return generatedActionFeature;
    }));

    logger.debug(`Additional Features from Action ${name}`, { actionFeatures });
    return actionFeatures;

  }


  /** Action fields that carry no mechanics: DDB rewrites the text of each option's copy. */
  static CHOICE_COPY_TEXT_FIELDS = new Set(["id", "ddbiChoiceOption", "entityTypeId", "description", "snippet"]);

  /** Whether same-named choice option copies of an action differ in anything but their text. */
  static _choiceCopiesDiffer(copies: IDDBAction[]): boolean {
    const mechanics = (action: IDDBAction) => JSON.stringify(Object.entries(action)
      .filter(([key]) => !DDBEnricherFactoryMixin.CHOICE_COPY_TEXT_FIELDS.has(key))
      .sort(([a], [b]) => a.localeCompare(b)));
    const first = mechanics(copies[0]);
    return copies.slice(1).some((copy) => mechanics(copy) !== first);
  }

  /**
   * Whether a built action feature already has one activity per choice option, named
   * "<name> (<option>)": an enricher that expands an unknown pick itself (Domino Strike).
   */
  static _featureCoversChoiceOptions(features: T5eFeatureMixinDataTypes[], labels: string[]): boolean {
    const names = features.flatMap((feature) => Object.values(foundry.utils.getProperty(feature, "system.activities") ?? {})
      .map((activity: any) => activity.name ?? ""));
    return labels.length > 0 && labels.every((label) => names.some((name) => name.endsWith(`(${label})`)));
  }

  /**
   * Group the choice option copies of an action by name. The feat mule collects every option's
   * copy of an action DDB only sends once the feat's choice is picked, tagged with
   * `ddbiChoiceOption`; a character import carries just the picked copy, so has no groups.
   */
  static _choiceCopyGroups(actions: IDDBAction[]): Map<string, IDDBAction[]> {
    const groups = new Map<string, IDDBAction[]>();
    for (const action of actions) {
      if (!action.ddbiChoiceOption) continue;
      const group = groups.get(action.name) ?? [];
      group.push(action);
      groups.set(action.name, group);
    }
    for (const [name, group] of groups) {
      if (group.length < 2) groups.delete(name);
    }
    return groups;
  }

  async _buildDefaultActionFeatures({ type = null }: { type?: IActionTypes | null } = {}): Promise<void> {
    const derivedType = type ?? this.ddbActionType ?? this.enricherType;
    if (!derivedType) return;
    const actions = this.getFeatureActionsName({ type: derivedType as IActionTypes });
    const choiceCopies = DDBEnricherFactoryMixin._choiceCopyGroups(actions.all);
    // per copy group: build only the first copy, or every copy labelled with its option
    const buildAllCopies = new Map<string, boolean>();

    const actionsToBuild = actions.all.map((action) => {
      return {
        action: {
          name: action.name,
          type: derivedType,
          id: action.id,
        },
      };
    });

    // console.warn(`Building Features from Actions for ${this.ddbParser.originalName}`, {
    //   type,
    //   derivedType,
    //   actionsToBuild,
    //   actions,
    // });

    let i = 1;
    for (const activityHint of actionsToBuild) {
      const actionActivity = foundry.utils.getProperty(activityHint, "action") as IDDBActivityAction;

      logger.debug(`Building activity from action ${actionActivity.name}`, { actionActivity, i });
      const copies = choiceCopies.get(actionActivity.name);
      const copy = copies?.find((action) => String(action.id) === String(actionActivity.id));
      if (copies && copy && copy !== copies[0] && !buildAllCopies.get(actionActivity.name)) {
        i++;
        continue;
      }
      const actionFeatures = await this._buildFeaturesFromAction(actionActivity);
      if (copies && copy) {
        if (copy === copies[0]) {
          const labels = copies.map((action) => action.ddbiChoiceOption?.label).filter((label): label is string => !!label);
          buildAllCopies.set(actionActivity.name, DDBEnricherFactoryMixin._choiceCopiesDiffer(copies)
            && labels.length === copies.length
            && !DDBEnricherFactoryMixin._featureCoversChoiceOptions(actionFeatures, labels));
        }
        if (buildAllCopies.get(actionActivity.name)) {
          for (const feature of actionFeatures) {
            foundry.utils.setProperty(feature, "flags.ddbimporter.choiceOptionLabel", copy.ddbiChoiceOption?.label);
          }
          this.defaultActionFeatures[actionActivity.name] = [
            ...(copy === copies[0] ? [] : this.defaultActionFeatures[actionActivity.name] ?? []),
            ...actionFeatures,
          ];
          i++;
          continue;
        }
      }
      this.defaultActionFeatures[actionActivity.name] = actionFeatures;

      // console.warn(`Features from actions ${this.ddbParser.originalName}`, {
      //   actionFeatures,
      //   activityHint,
      //   this: this,
      //   activityMatchedFeatures: this.defaultActionFeatures,
      //   i,
      // });
      i++;
    }

    logger.debug(`Default Feature Action Build Complete for ${this.ddbParser.originalName}`, {
      this: this,
      defaultActionFeatures: this.defaultActionFeatures,
    });
  }

  // the null default predates typing; downstream only truthy-checks these fields
  async customFunction(options: ICustomFunctionOptions = { name: null, activity: null }): Promise<void> {
    await this.loadedEnricher?.customFunction(options);
  }

  /** Swap `ChangeHelper.SELF_IDENTIFIER` in the document's effects for the document's identifier. */
  resolveSelfIdentifier(): void {
    if (!this.data) return;
    const identifier = (foundry.utils.getProperty(this.data, "system.identifier") as string | undefined)
      || this.loadedEnricher?.documentIdentifier;
    if (identifier) ChangeHelper.resolveSelfIdentifier(this.data.effects, identifier);
  }

  async cleanup(options: any = {}): Promise<void> {
    this.resolveSelfIdentifier();
    await this.loadedEnricher?.cleanup(options);
    const paladinAura = DDBDataUtils.baseClassName(this.ddbParser?.klass) === "Paladin" && (/^Aura of /i).test(this.ddbParser.originalName);
    if (this.data) {
      EffectPresentation.applyIconVisibility(this.data, { paladinAura });
      ActionIcons.apply(this.data);
    }
  }

}

// This loop makes the delegate getters. A getter returns the value from
// the loaded enricher without change. If no enricher is loaded, the getter
// returns the default value from the table. The getters are not
// enumerable. Class accessors are also not enumerable.
// DDBEnricherFactoryMixin.pure.test.ts examines this behavior.
for (const [key, spec] of Object.entries(DELEGATED_GETTERS) as [string, IDelegateSpec][]) {
  Object.defineProperty(DDBEnricherFactoryMixin.prototype, key, {
    get(this: DDBEnricherFactoryMixin<any>) {
      if (this.loadedEnricher) {
        const value = (this.loadedEnricher as any)[key];
        return spec.coalesceMissing ? (value ?? spec.default(this)) : value;
      }
      return spec.default(this);
    },
    configurable: true,
    enumerable: false,
  });
}

// This interface merges with the class. It gives types to the getters
// that the loop above makes. The type of each getter is the same as the
// type of the getter it replaced.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
interface DDBEnricherFactoryMixin<THint = string> {
  readonly type: IDDBActivityType | null;
  readonly activity: IDDBActivityData | null;
  readonly effects: IDDBEffectHint[];
  readonly override: IDDBOverrideData | null;
  readonly additionalActivities: IDDBAdditionalActivity[];
  readonly additionalAdvancements: I5eAdvancement[];
  readonly useDefaultAdditionalActivities: boolean;
  readonly usesOnActivity: boolean;
  readonly documentStub: IDDBDocumentStub | null;
  readonly clearAutoEffects: boolean;
  readonly clearAutoStatusEffect: boolean;
  readonly addAutoAdditionalActivities: boolean;
  readonly keepParsedActivities: boolean;
  readonly addToDefaultAdditionalActivities: boolean;
  readonly builtFeaturesFromActionFilters: any[];
  readonly itemMacro: IDDBItemMacro | null;
  readonly setMidiOnUseMacroFlag: IDDBSetMidiOnUseMacroFlag | null;
  readonly stopDefaultActivity: boolean;
  readonly parseAllChoiceFeatures: boolean;
  readonly noChoiceBuild: boolean;
  readonly mergeChoiceActivities: boolean;
  readonly noSuppressedChoiceModifiers: boolean;
  readonly ddbMacroDescriptionData: IDDBMacroDescriptionData | null;
  readonly summonsFunction: ((data: ICompanionData) => Promise<ICompanionResult>) | null;
  readonly generateSummons: boolean;
  readonly noVersatile: boolean;
  readonly noDescriptionSpells: boolean;
  readonly ignoredDescriptionSpells: string[];
  readonly choiceComponentFeatureName: string | null;
  readonly identifier: string | null;
  readonly combineGrantedDamageModifiers: boolean;
  readonly combineDamageTypes: boolean;
}

export default DDBEnricherFactoryMixin;
