import { DICTIONARY } from "../../../config/_module";
import { logger, utils } from "../../../lib/_module";
import DDBDescriptions from "../../lib/DDBDescriptions";
import DDBEnricherFactoryMixin from "../../enrichers/mixins/DDBEnricherFactoryMixin";
import SystemHelpers from "../../../lib/SystemHelpers";
import BehaviorHelper from "../../enrichers/effects/BehaviorHelper";
import EnchantmentEffects from "../../enrichers/effects/EnchantmentEffects";

const ACTIVITY_TYPES =  DICTIONARY.parsing.activity.types;

interface IDDBActivityFactoryMixin<TDoc extends string = TAFMDocTypes> {
  enricher?: any;
  activityGenerator?: any;
  documentType?: TDoc | null;
  notifier?: NotifierV1 | null;
  useMidiAutomations?: boolean;
  usesOnActivity?: boolean;
}

export default abstract class DDBActivityFactoryMixin<TDoc extends string = TAFMDocTypes> {

  abstract name: string | null;
  abstract isAction: boolean | null;
  abstract legacy: boolean;
  abstract is2014: boolean;
  abstract is2024: boolean;
  abstract originalName: string;
  abstract rawCharacter: I5ePCData | I5eMonsterData | null;
  enricher: DDBEnricherFactoryMixin<any>;
  activityGenerator: new (...args: any[]) => TDDBActivityTypes;
  additionalActivities: IAdditionalActivityOutline[] = [];
  // a document can pass through more than one build path; the extras are emitted once
  _multiSaveGenerated = false;
  _checkGenerated = false;
  // Activity description values inherited wholesale from the parent document rather than
  // written for one activity. Keyed by VALUE so clones and enricher id rewrites are covered,
  // and so an enricher-authored replacement de-stages itself. See _finaliseActivityDescriptions().
  _inheritedActivityDescriptions = new Set<string>();
  documentType: TDoc | null = null;
  useMidiAutomations = false;
  usesOnActivity = false;
  ignoreActivityGeneration = false;
  forceDefaultActionBuild = false;
  // assigned by subclass constructors (data stub generation) before any read
  data!: I5ePCItem | I5eFeatureItem | I5eMonsterItem | I5eVehicleItem;
  notifier: NotifierV1 | null;

  // These properties are used throughout the class but defined in subclasses,
  // whose constructors assign them before any read here.
  // Subclasses use narrower unions (IActionTypes, TDDBMonsterActionType, "spell", ...)
  type!: string;
  activityType!: IDDBActivityType;
  activityTypes: string[] = [];
  ddbDefinition!: IDDBCommonDefinition;
  ddbData!: IDDBData;
  activities: TDDBActivityTypes[] = [];

  constructor({
    enricher = null, activityGenerator, documentType = null, notifier = null, useMidiAutomations = false,
    usesOnActivity = false,
  }: IDDBActivityFactoryMixin = {}) {
    this.enricher = enricher;
    this.activityGenerator = activityGenerator;
    this.documentType = documentType as TDoc;
    this.notifier = notifier;
    this.useMidiAutomations = useMidiAutomations;
    this.usesOnActivity = usesOnActivity;
  }

  async loadEnricher(): Promise<void> {
    await this.enricher.init();
    await this.enricher.load({
      ddbParser: this as unknown as TDDBParsers,
    });
  }

  cleanup(): void {
    if (this.usesOnActivity) {
      foundry.utils.setProperty(this.data, "system.uses", {
        spent: null,
        max: null,
        recovery: [],
      });
    }
  }

  _getSaveActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.SAVE,
      ddbParent: this,
      nameIdPrefix: "save",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateSave: true,
      generateDamage: !["weapon"].includes(this.documentType!),
      generateRange: !["spell", "weapon"].includes(this.documentType!),
    }, options));

    return activity;
  }

  _getAttackActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.ATTACK,
      ddbParent: this,
      nameIdPrefix: "attack",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    const mergedOptions: TDDBActivityBuildOptions = foundry.utils.mergeObject({
      generateAttack: true,
      generateDamage: !["weapon"].includes(this.documentType!),
      generateRange: !["spell", "weapon"].includes(this.documentType!),
    }, options);

    activity.build(mergedOptions);
    return activity;
  }

  _getUtilityActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.UTILITY,
      ddbParent: this,
      nameIdPrefix: "utility",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateDamage: false,
      generateRange: !["spell", "weapon"].includes(this.documentType!),
    }, options));

    return activity;
  }

  _getTeleportActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.TELEPORT,
      ddbParent: this,
      nameIdPrefix: "teleport",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateAttack: false,
      generateDamage: false,
      generateRange: !["spell", "weapon"].includes(this.documentType!),
    }, options));

    return activity;
  }

  _getRollActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.UTILITY,
      ddbParent: this,
      nameIdPrefix: "roll",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateRoll: true,
      generateDamage: false,
      generateRange: !["spell", "weapon"].includes(this.documentType!),
    }, options));

    return activity;
  }

  _getForwardActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.FORWARD,
      ddbParent: this,
      nameIdPrefix: "forward",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject(options));

    return activity;
  }

  _getHealActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.HEAL,
      ddbParent: this,
      nameIdPrefix: "heal",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateActivation: true,
      generateDamage: false,
      generateHealing: true,
      generateRange: !["spell"].includes(this.documentType!),
    }, options));

    return activity;
  }

  _getDamageActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.DAMAGE,
      ddbParent: this,
      nameIdPrefix: "damage",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateAttack: false,
      generateDamage: !["weapon"].includes(this.documentType!),
      generateRange: !["spell", "weapon"].includes(this.documentType!),
    }, options));
    return activity;
  }

  _getEnchantActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.ENCHANT,
      ddbParent: this,
      nameIdPrefix: "enchant",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateAttack: false,
      generateRange: !["spell"].includes(this.documentType!),
      generateDamage: false,
    }, options));
    return activity;
  }

  _getSummonActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.SUMMON,
      ddbParent: this,
      nameIdPrefix: "summon",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateAttack: false,
      generateRange: !["spell"].includes(this.documentType!),
      generateDamage: false,
    }, options));
    return activity;
  }

  _getCheckActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.CHECK,
      ddbParent: this,
      nameIdPrefix: "check",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateAttack: false,
      generateRange: false,
      generateDamage: false,
      generateCheck: true,
      generateActivation: true,
    }, options));
    return activity;
  }

  _getDDBMacroActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.DDBMACRO,
      ddbParent: this,
      nameIdPrefix: "mac",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    activity.build(foundry.utils.mergeObject({
      generateAttack: false,
      generateRange: false,
      generateDamage: false,
      generateCheck: false,
      generateActivation: true,
      generateTarget: true,
      generateDDBMacro: true,
      targetOverride: {
        override: true,
        template: {
          contiguous: false,
          type: "",
          size: "",
          units: "ft",
        },
        affects: {},
      },
    }, options));
    return activity;
  }

  _getCastActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.CAST,
      ddbParent: this,
      nameIdPrefix: "cast",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    const buildOptions = foundry.utils.mergeObject({
      generateAttack: false,
      generateRange: false,
      generateDamage: false,
      generateSpell: true,
      generateActivation: true,
    }, options);

    activity.build(buildOptions);
    return activity;
  }

  _getActivitiesType(): any {
    logger.error(`This method should be over ridden`, {
      this: this,
    });
    return null;
  }

  _getTransformActivity({ name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const activity = new this.activityGenerator({
      name,
      type: ACTIVITY_TYPES.TRANSFORM,
      ddbParent: this,
      nameIdPrefix: "tran",
      nameIdPostfix: nameIdPostfix ?? this.type,
    });

    const buildOptions = foundry.utils.mergeObject({
      generateAttack: false,
      generateRange: true,
      generateDamage: false,
      generateSpell: false,
      generateActivation: true,
    }, options);

    activity.build(buildOptions);
    return activity;
  }

  getActivity({ typeOverride = null, typeFallback = null, name = null, nameIdPostfix = null }: { typeOverride?: string | null; typeFallback?: string | null; name?: string | null; nameIdPostfix?: any } = {}, options: TDDBActivityBuildOptions = {}): any {
    const type = typeOverride ?? this._getActivitiesType();
    this.activityTypes.push(type);
    const data = { name, nameIdPostfix };
    switch (type) {
      case "save":
        return this._getSaveActivity(data, options);
      case "attack":
        return this._getAttackActivity(data, options);
      case "damage":
        return this._getDamageActivity(data, options);
      case "heal":
        return this._getHealActivity(data, options);
      case "utility":
        return this._getUtilityActivity(data, options);
      case "enchant":
        return this._getEnchantActivity(data, options);
      case "summon":
        return this._getSummonActivity(data, options);
      case "check":
        return this._getCheckActivity(data, options);
      case "ddbmacro":
        return this._getDDBMacroActivity(data, options);
      case "forward":
        return this._getForwardActivity(data, options);
      case "cast":
        return this._getCastActivity(data, options);
      case "transform":
        return this._getTransformActivity(data, options);
      case "roll":
        return this._getRollActivity(data, options);
      case "teleport":
        return this._getTeleportActivity(data, options);
      default:
        if (typeFallback) return this.getActivity({ typeOverride: typeFallback, name, nameIdPostfix }, options);
        return undefined;
    }
  }

  async _generateActivity({
    hintsOnly = false, name = null, nameIdPostfix = null, typeOverride = null, typeFallback = null,
  }: {
    hintsOnly?: boolean;
    name?: string | null;
    nameIdPostfix?: any;
    typeOverride?: string | null;
    typeFallback?: string | null;
  } = {}, optionsOverride: TDDBActivityBuildOptions = {},
  ): Promise<string | undefined> {
    if (this.ignoreActivityGeneration) return undefined;
    if (hintsOnly && !this.enricher.activity && !this.enricher.type) return undefined;
    if (this.enricher.type === "none" || this.enricher.activity?.type === "none") return undefined;

    const activityOptions: TDDBActivityBuildOptions = (foundry.utils.getProperty(this.enricher, "activity.options") ?? {}) as TDDBActivityBuildOptions;
    const options: TDDBActivityBuildOptions = foundry.utils.mergeObject(
      foundry.utils.deepClone(optionsOverride),
      foundry.utils.deepClone(activityOptions),
    ) as TDDBActivityBuildOptions;

    if (this.usesOnActivity || this.enricher.usesOnActivity) {
      const uses = foundry.utils.getProperty(this.data, "system.uses") as I5eSystemLimitedUses | I5eConsumableUses | undefined;
      if (uses) {
        options.usesOverride = foundry.utils.deepClone(uses);
        options.usesOverride.override = true;
        options.generateUses = true;
      } else {
        logger.warn(`No system.uses found on ${this.data.name} when generating activity uses override`);
      }
    }

    const activity = this.getActivity({
      typeOverride: typeOverride ?? this.enricher.type ?? this.enricher.activity?.type,
      name,
      nameIdPostfix,
      typeFallback,
    }, options);


    if (!activity) {
      logger.debug(`No Activity type found for ${this.data.name}`, {
        this: this,
      });
      return undefined;
    }

    if (!this.activityType) this.activityType = activity.data.type;

    // a primaryOnly hint (a placer's area and region behaviors) must not also land on the
    // extras the parser generates beside the first activity
    const primaryOnly = this.enricher.activity?.primaryOnly === true && this.activities.length > 0;
    if (!primaryOnly) await this.enricher.applyActivityOverride(activity.data);
    this.activities.push(activity);

    if (this.enricher.activity?.addSingleFreeUse) {
      const singleActivity = foundry.utils.deepClone(activity.data);
      singleActivity.name = `${singleActivity.name} (Free use)`;
      singleActivity._id = `${singleActivity._id.slice(0, -3)}fre`;
      foundry.utils.setProperty(singleActivity, "consumption.targets", [
        {
          type: "activityUses",
          target: "",
          value: "1",
          scaling: {
            mode: "",
            formula: "",
          },
        },
      ]);
      const period = this.enricher.activity.addSingleFreeRecoveryPeriod ?? "lr";
      foundry.utils.setProperty(singleActivity, "uses", {
        override: true,
        max: "1",
        spent: 0,
        recovery: [{ period, type: "recoverAll", formula: undefined }],
      });
      foundry.utils.setProperty(this.data, `system.activities.${singleActivity._id}`, singleActivity);
    }

    foundry.utils.setProperty(this.data, `system.activities.${activity.data._id}`, activity.data);

    return activity.data._id;
  }

  // subclasses such as DDBSpell may return undefined when generation is skipped
  async _generateAdditionalActivities(): Promise<string[] | undefined> {
    if (!this.enricher.addAutoAdditionalActivities) return [];
    if (this.additionalActivities.length === 0) return [];
    let i = 0;
    const ids: string[] = [];
    for (const activityData of this.additionalActivities) {
      const id = await this._generateActivity({
        hintsOnly: false,
        name: activityData.name,
        nameIdPostfix: i,
        typeOverride: activityData.type,
      }, activityData.options);
      logger.debug(`Generated additional Activity with id ${id}`, {
        this: this,
        activityData,
        id,
      });
      if (id) ids.push(id);
      i++;
    }
    return ids;
  }

  /**
   * Give every region-placing activity that carries behaviors a display profile when its
   * enricher chose none (BehaviorHelper.assignDisplayDefaults). Runs after every sibling
   * exists and the effects are linked, so a trigger's target activity can be inspected for
   * damage types and applied statuses.
   */
  _activityDisplayDefaults(): void {
    const activities = foundry.utils.getProperty(this.data, "system.activities") as Record<string, I5eActivity> | undefined;
    if (!activities) return;
    const documentTemplateType = foundry.utils.getProperty(this.data, "system.target.template.type") as string | undefined;
    const standaloneEffects = foundry.utils.getProperty(this.data, "flags.ddbimporter.standaloneEffects") as I5eEffectData[] | undefined;
    BehaviorHelper.assignDisplayDefaults(activities, {
      documentTemplateType: documentTemplateType ?? "",
      effects: this.data.effects ?? [],
      standaloneEffects: standaloneEffects ?? [],
    });
  }

  /**
   * Give every region behavior a name, which becomes the name of the RegionBehavior
   * the activity places. Enrichers can pass one to the BehaviorHelper builders and
   * the native behaviors derive theirs at build time; a `ddbMacro` behavior can only
   * be named once every sibling activity its `activity` id might point at exists
   */
  _activityBehaviorNaming(): void {
    const activities = foundry.utils.getProperty(this.data, "system.activities") as Record<string, I5eActivity> | undefined;
    if (!activities) return;
    for (const activity of Object.values(activities)) {
      const behaviors = activity.behaviors;
      if (!Array.isArray(behaviors)) continue;
      for (const behavior of behaviors) {
        if (behavior.name || behavior.type !== "ddbMacro") continue;
        const config = (behavior.config ?? {}) as {
          activity?: string;
          args?: { activityName?: string };
        };
        const target = config.activity ? activities[config.activity] : undefined;
        // no activity id or name means the behavior uses the activity it hangs off
        behavior.name = target?.name || config.args?.activityName || activity.name || "";
      }
    }
  }

  /**
   * dnd5e falls back to the item's chat/full description when an activity description is
   * empty, and an activity description replaces that fallback rather than adding to it.
   * An inherited snippet is worth keeping only when it says
   * something shorter than the card would otherwise show: text that simply repeats the
   * document description, or that runs through several labelled sections describing the
   * whole feature, is dropped
   */
  _finaliseActivityDescriptions(): void {
    const inherited = this._inheritedActivityDescriptions;
    if (inherited.size === 0) return;

    const activities = foundry.utils.getProperty(this.data, "system.activities") as Record<string, I5eActivity> | undefined;
    const description = foundry.utils.getProperty(this.data, "system.description") as { chat?: string | null; value?: string | null } | undefined;
    const chat = description?.chat?.trim() ?? "";
    const value = description?.value?.trim() ?? "";

    for (const activity of Object.values(activities ?? {})) {
      const current = activity.description?.value;
      if (!current || !inherited.has(current)) continue;
      const repeatsDocument = (chat !== "" && utils.stringKindaEqual(current, chat))
        || (value !== "" && utils.stringKindaEqual(current, value));
      const wholeFeature = DDBDescriptions.sectionLabelCount(current) >= 2;
      if (!repeatsDocument && !wholeFeature) continue;
      // "" and not "<p></p>": blank markup is truthy and would suppress the native fallback
      activity.description!.value = "";
      logger.debug(`Cleared an inherited activity description on ${this.name}`, {
        activity: activity.name,
        repeatsDocument,
        wholeFeature,
      });
    }

    inherited.clear();
  }

  /**
   * Drop the parsed effects for an enricher that builds its own (`clearAutoEffects`), with the
   * links activities already hold to them: an activity built from a DDB action links the effects
   * it generates as it is built (Spirits from Beyond's Controlled Channeling), which would
   * otherwise point at an effect that no longer exists.
   */
  _clearAutoEffects(): void {
    const cleared = new Set((this.data.effects ?? []).map((effect) => effect._id).filter(Boolean));
    this.data.effects = [];
    if (cleared.size === 0) return;
    const activities = (foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivity>;
    for (const activity of Object.values(activities)) {
      if (activity.effects) activity.effects = activity.effects.filter((link) => !cleared.has(link._id));
    }
  }

  _activityEffectLinking(): void {
    const documentEffects = this.data.effects;
    if (!documentEffects || documentEffects.length === 0) return;
    if (!foundry.utils.hasProperty(this.data, "system.activities")) return;
    // snapshot eligibility first: the loop below fills each activity's effects as it goes
    const eligible = Object.entries(this.data.system.activities as Record<string, I5eActivity>)
      .filter(([, activity]) => activity.effects && activity.effects.length === 0
        && !foundry.utils.getProperty(activity, "flags.ddbimporter.noeffect"));
    // an enchantment's rider effects are copied in by the enchantment, never applied by an activity
    const riderIds = new Set(documentEffects.flatMap((effect) =>
      (foundry.utils.getProperty(effect, "flags.ddbimporter.effectRiders") as string[] | undefined) ?? []));
    const namesRequired = (effect: I5eEffectData): string[] =>
      foundry.utils.hasProperty(effect, "flags.ddbimporter.activitiesMatch")
        ? foundry.utils.getProperty(effect, "flags.ddbimporter.activitiesMatch") as string[]
        : foundry.utils.hasProperty(effect, "flags.ddbimporter.activityMatch")
          ? [foundry.utils.getProperty(effect, "flags.ddbimporter.activityMatch")] as string[]
          : [];
    const excluded = (effect: I5eEffectData, activityId: string, activity: I5eActivity): boolean => {
      const ids = foundry.utils.getProperty(effect, "flags.ddbimporter.activityIdsExclude") as string[] | undefined;
      return !!ids && (ids.includes(activityId) || ids.includes(activity._id ?? ""));
    };
    // A type preference resolves once per effect, over the eligible activities that also pass the
    // effect's name filter and exclusions; null means no listed type is present, so nothing links.
    const resolvedTypes = new Map<I5eEffectData, string | null>();
    const resolvedType = (effect: I5eEffectData): string | null | undefined => {
      const types = foundry.utils.getProperty(effect, "flags.ddbimporter.activityTypesMatch") as string[] | undefined;
      if (!types?.length) return undefined;
      if (!resolvedTypes.has(effect)) {
        const names = namesRequired(effect);
        const candidates = eligible.filter(([id, activity]) => !excluded(effect, id, activity)
          && (names.length === 0 || names.includes(activity.name ?? "")));
        resolvedTypes.set(effect, types.find((type) => candidates.some(([, activity]) => activity.type === type)) ?? null);
      }
      return resolvedTypes.get(effect);
    };
    // A condition read from the text is imposed by the save or attack, never by a check (the
    // escape or release roll that ends it: dnd5e's own monsters link no effect to a check) or by a
    // heal beside it (Nymph's Gaze's Stunned is not part of its heal). A heal that is the
    // document's only activity keeps it: Immobile Restoration heals the vampire and petrifies it in
    // one go. A condition hint that names the check or heal still links.
    const conditionCarriers = eligible.filter(([, activity]) => activity.type !== "heal" && activity.type !== "check");
    const refusesCondition = (activity: I5eActivity): boolean => activity.type === "check"
      || (activity.type === "heal" && conditionCarriers.length > 0);
    for (const [activityId, activity] of eligible) {
      // A form-mode transform offers every linked effect as a selectable form, the first being the
      // default, so it only takes effects that name it and never the document's unmatched ones. An
      // enricher can ask the same of any activity (namedEffectsOnly): a roll that picks between its
      // own effects should not also offer the condition the feature's save imposes.
      const namedOnly = (activity.type === "transform" && activity.transform?.mode === "form")
        || foundry.utils.getProperty(activity, "flags.ddbimporter.namedEffectsOnly") === true;
      for (const effect of documentEffects) {
        const ignoreTransfer = foundry.utils.getProperty(effect, "flags.ddbimporter.ignoreTransfer") ?? false;
        if (effect.transfer && !ignoreTransfer) continue;
        if (effect._id && riderIds.has(effect._id)) continue;
        if (foundry.utils.getProperty(effect, "flags.ddbimporter.noeffect")) continue;
        const activityNamesRequired = namesRequired(effect);
        const type = resolvedType(effect);
        if (namedOnly && activityNamesRequired.length === 0 && type === undefined) continue;
        if (activityNamesRequired.length === 0 && type === undefined && Array.from(effect.statuses ?? []).length > 0
          && refusesCondition(activity)) continue;
        if (activityNamesRequired.length > 0 && !activityNamesRequired.includes(activity.name ?? "")) continue;
        if (type !== undefined && activity.type !== type) continue;
        if (excluded(effect, activityId, activity)) continue;
        if (!effect._id) effect._id = foundry.utils.randomID();
        const onSave = foundry.utils.getProperty(effect, "flags.ddbimporter.effectOnSave") === true;
        activity.effects!.push({
          _id: effect._id,
          ...(onSave ? { onSave } : {}),
          level: foundry.utils.getProperty(effect, "flags.ddbimporter.effectIdLevel") ?? { min: null, max: null },
          riders: {
            activity: foundry.utils.getProperty(effect, "flags.ddbimporter.activityRiders") as string[] ?? [],
            effect: foundry.utils.getProperty(effect, "flags.ddbimporter.effectRiders") as string[] ?? [],
            item: foundry.utils.getProperty(effect, "flags.ddbimporter.itemRiders") as string[] ?? [],
          },
        });
      }
      this.data.system.activities[activityId] = activity;
    }

    // Track changes to rider activities & effects and store in item flags
    const riders = { activity: new Set<string>(), effect: new Set<string>() };
    for (const activityId of Object.keys(this.data.system.activities)) {
      const activity = this.data.system.activities[activityId];
      if (activity.type !== "enchant") continue;
      for (const e of activity.effects ?? []) {
        e.riders?.activity?.forEach((activity: string) => {
          riders.activity.add(activity);
        });
        e.riders?.effect?.forEach((effect: string) => {
          riders.effect.add(effect);
        });
      }
    }

    foundry.utils.setProperty(this.data, "flags.dnd5e.riders", {
      activity: Array.from(riders.activity),
      effect: Array.from(riders.effect),
    });

    EnchantmentEffects.zeroConsumptionClears(this.data);

  }


  static getDamageParts(modifiers: any[], typeOverride: string | null = null): any[] {
    return modifiers
      .filter((mod: any) => Number.isInteger(mod.value)
        || (mod.dice ? mod.dice : mod.die ? mod.die : undefined) !== undefined,
      )
      .map((mod: any) => {
        const die = mod.dice ? mod.dice : mod.die ? mod.die : undefined;
        if (die) {
          const damage = SystemHelpers.buildDamagePart({
            damageString: die.diceString,
            type: typeOverride ?? mod.subType,
          });
          return damage;
        } else if (mod.value) {
          const damage = SystemHelpers.buildDamagePart({
            damageString: mod.value,
            type: typeOverride ?? mod.subType,
          });
          return damage;
        } else if (mod.fixedValue) {
          const damage = SystemHelpers.buildDamagePart({
            damageString: mod.fixedValue,
            type: typeOverride ?? mod.subType,
          });
          return damage;
        } else {
          return null;
        }
      }).filter((part: any) => part !== null);
  }

  static filterCombinedDamageParts(damageParts: any[]): any[] {
    const tracker: Record<string, any> = {};

    for (const part of damageParts) {
      const partKey = `${part.number ?? ""}${part.denomination ?? ""}${part.bonus ?? ""}${part.custom}${part.formula}`;
      if (tracker[partKey]) {
        tracker[partKey].types.push(...part.types);
      } else {
        tracker[partKey] = part;
      }
    }

    return Object.values(tracker);
  }

  static getCombinedDamageModifiers(modifiers: any[]): any[] {
    const damageModifiers = modifiers.filter((m: any) => m.type === "damage");

    const additionalDamageParts = DDBActivityFactoryMixin.getDamageParts(
      damageModifiers
        .filter((mod: any) => mod.type === "damage" && (!mod.restriction || mod.restriction === "")),
    );

    return DDBActivityFactoryMixin.filterCombinedDamageParts(additionalDamageParts);

  }

  // A document with more modes than this is a table, a set of unrelated properties or loosely
  // written third-party text. Flat prose carries no structure to trust, so this is where a run
  // of loose saves stops being a set of modes.
  static MULTI_SAVE_MAX_EXTRAS = 5;

  // Labelled sections ARE trustworthy structure, so they get a higher ceiling - a beholder's
  // eye ray table is legitimately ten modes. Past this the text is probably a statblock, not a feature.
  static MULTI_SAVE_MAX_SECTIONS = 10;

  /**
   * The labelled sections of a description that each name a saving throw.
   *
   * DDB writes a multi-mode item's properties as bold-labelled subsections - "Acid Jet.",
   * "Frost Shot.", "Empty Light of Death." - and it is those labels, not the saves themselves,
   * that tell one property from another. Returns an empty list unless at least two sections
   * carry a save, so a single-save document is never reshaped.
   *
   * `<table>` blocks are stripped first: a random-table item states a different save on every
   * row and none of them is a property of the item.
   */
  _saveBearingSections(text: string): { slice: ISectionSlice; save: IParsedSave }[] {
    if (!text?.trim()) return [];
    const source = DDBDescriptions.stripTables(text);
    // a die-roll row ("1-4.", "5-6.": a d6 table of what the target does) that the roll introduces
    // ("roll a d4 on each of its turns:", "Roll 1d6: on a"), or that follows another row of it, is a
    // line of that roll, and the save it may name is the effect's repeat. A roll that ends its own
    // sentence ("At dawn, roll a d6 to recover charges. Choose a mode:") introduces nothing.
    const rollsDie = (html: string) => {
      const text = utils.stripHtml(html).trim();
      const sentences = text.split(/(?<=[.!?])\s+/);
      // "roll a d6. On a" keeps the roll in the sentence before
      const last = (/^on an?$/i).test(sentences.at(-1) ?? "") ? sentences.slice(-2).join(" ") : sentences.at(-1) ?? "";
      return (/\brolls?\s+(?:(?:a|an|one|\d+)\s*)?d\d+\b/i).test(last) && (/(?::|\bon an?)$/i).test(last);
    };
    const bearingIn = (sections: ISectionSlice[]) => {
      const bearing: { slice: ISectionSlice; save: IParsedSave }[] = [];
      let lastWasRow = false;
      sections.forEach((slice, index) => {
        const isRange = (/^\d+\s*[-\u2013\u2014]\s*\d+$/).test(slice.rawLabel.trim());
        const before = source.slice(index > 0 ? sections[index - 1].start : 0, slice.start);
        lastWasRow = isRange && (lastWasRow || rollsDie(before));
        if (lastWasRow) return;
        // only the first save in a section counts: a repeat is the "repeat the save at the end of
        // each of its turns" restatement of the one the section already described
        const [save] = DDBDescriptions.parseSaves(slice.section);
        if (save) bearing.push({ slice, save });
      });
      return bearing;
    };
    let bearing = bearingIn(DDBDescriptions.sections(source));
    // A lair block heads all its options with one "Lair Actions" heading (and its regional effects
    // with another) and labels each option in bold, so the heading level folds several saves into
    // one section. The bold level is the finer split wherever it finds more.
    const labelled = bearingIn(DDBDescriptions.sections(source, { belowHeadings: true }));
    if (labelled.length > bearing.length) bearing = labelled;
    // The ceiling is applied here rather than at emission so every consumer agrees: a document
    // past it is not multi-mode at all, and its primary keeps its own name and its own scope.
    if (bearing.length < 2 || bearing.length > DDBActivityFactoryMixin.MULTI_SAVE_MAX_SECTIONS) return [];
    return bearing;
  }

  // Beyond this a "label" is a prerequisite clause or a sentence, not a name for an activity.
  static MULTI_SAVE_NAME_MAX_LENGTH = 40;

  /**
   * Trim a DDB section label down to an activity name, or return "" when it does not read as a
   * name at all.
   *
   * DDB terminates labels with a period or colon and often appends a charge cost
   * ("Splashing Mucous (1 Charge)"). Some sections are labelled with a wholly parenthesised
   * qualifier instead - Silverwind's "(Prerequisite: 8th level, Fey Ancestry trait...)" - and
   * those fall back to the ability-and-save name.
   */
  static multiSaveActivityName(rawLabel: string): string {
    const name = rawLabel
      .replace(/\s*\((?:\d+\s*charges?|\d+\s*uses?)\)\s*$/i, "")
      .replace(/[.:;]+$/, "")
      .trim();
    if (name.startsWith("(")) return "";
    if (name.length > DDBActivityFactoryMixin.MULTI_SAVE_NAME_MAX_LENGTH) return "";
    return name;
  }

  /** "Dex Save", or "Str/Dex Save" for an either/or, used when no section label names the mode. */
  static multiSaveFallbackName(save: IParsedSave): string {
    const abilities = save.ability
      .map((ability) => `${ability.charAt(0).toUpperCase()}${ability.slice(1)}`)
      .join("/");
    return `${abilities} Save`;
  }

  /**
   * Whether the text leading up to the second labelled section offers its sections as alternative
   * uses of the feature, each one a use in its own right: "The dragon uses one of the following
   * breath weapons", "choosing one of the following options", "uses the option that matches its
   * incarnation", "the roar has a different effect, as detailed below". Sections that are what
   * happens to a target afterwards ("apply one of the effects below at random", a d6 behaviour
   * table, a repeat save) are not, and neither are modes the monster can pick again on later turns
   * without spending anything ("as a bonus action on later turns ... one of the following effects").
   * Only the sentence offering the choice is read, never the first mode's own rules.
   */
  static sectionsAreAlternatives(leadIn: string): boolean {
    const offer = /\bone of the following\b|\bthe option that\b|\bas detailed below\b/i;
    const sentence = leadIn.split(/(?<=[.!?])\s+/).find((part) => offer.test(part));
    if (!sentence) return false;
    if ((/\b(?:later|subsequent) turns?\b/i).test(sentence)) return false;
    // "the target suffers one of the following effects at random" happens to a target; "each
    // creature ... is subjected to one of the following effects of the tanker's choice" is a mode
    if (!(/\bchoice\b/i).test(sentence)
      && (/\b(?:target|creature)s?\b[^.]*?\bone of the following\b/i).test(sentence)) return false;
    return true;
  }

  /**
   * Emit one save activity per property beyond the first for a document whose rules text
   * describes several saving throws.
   *
   * Only the first save survives the single-save parsers (`DDBItem.parseSaveFromDescription`,
   * `DDBDescriptions.dcParser`), so everything else an item does exists only as prose. Where the
   * text is sectioned each section becomes an activity named after its own label and carrying its
   * own damage and area; where it is flat the saves are deduplicated by roll and DC and named
   * "<Abl> Save".
   *
   * Nothing is emitted when an enricher already authors additional activities
   */
  _multiSaveActivityGeneration({
    text,
    primarySave = null,
    skipFirstSection = true,
    noSpellslot = false,
    sectionDamage = true,
    targetOverrideForSection = null,
    flatTargetFor = null,
    maxExtras = DDBActivityFactoryMixin.MULTI_SAVE_MAX_EXTRAS,
    sectionConsumption = false,
  }: {
    text: string;
    primarySave?: I5eActivitySave | null;
    /** false when the primary activity describes something else - a weapon attack, say - and every section is an extra */
    skipFirstSection?: boolean;
    noSpellslot?: boolean;
    sectionDamage?: boolean;
    targetOverrideForSection?: ((section: string) => I5eActivityTarget | null) | null;
    /**
     * Reads a target from a piece of text. When given, each save of a text without labelled
     * sections takes the target its own sentences name (`flatSaveTarget`) instead of the one read
     * from the whole document.
     */
    flatTargetFor?: ((text: string) => I5eActivityTarget) | null;
    maxExtras?: number;
    /**
     * Labelled modes after the first spend what the first does, when the text offers them as
     * alternatives (`sectionsAreAlternatives`). Only where the first section is the primary
     * activity's own mode (`skipFirstSection`): beside an attack, a section can be what a hit adds
     * rather than an alternative to it.
     */
    sectionConsumption?: boolean;
  }): void {
    if (this._multiSaveGenerated) return;
    this._multiSaveGenerated = true;
    if (!this.enricher.addAutoAdditionalActivities) return;
    // an enricher that authors its own extras, unless it says they sit beside the parsed ones
    if ((this.enricher.additionalActivities ?? []).length > 0 && !this.enricher.keepParsedActivities) return;
    if (!text?.trim()) return;

    const outlines: IAdditionalActivityOutline[] = [];
    const sections = this._saveBearingSections(text);

    if (sections.length >= 2) {
      const modesSpend = sectionConsumption && skipFirstSection
        && DDBActivityFactoryMixin.sectionsAreAlternatives(
          DDBDescriptions.plainText(DDBDescriptions.stripTables(text).slice(0, sections[1].slice.start)),
        );
      for (const { slice, save } of skipFirstSection ? sections.slice(1) : sections) {
        const name = DDBActivityFactoryMixin.multiSaveActivityName(slice.rawLabel)
          || DDBActivityFactoryMixin.multiSaveFallbackName(save);
        outlines.push(DDBActivityFactoryMixin.#multiSaveOutline({
          name, save, section: slice.section, noSpellslot, sectionDamage, targetOverrideForSection,
          consumption: modesSpend,
        }));
      }
    } else {
      const flatText = DDBDescriptions.stripTables(text);
      // a swallower's own roll to keep its meal down is no save its target makes: it is the
      // monster's, built as its own self "Regurgitate Save"
      const plainFlatText = DDBDescriptions.plainText(flatText);
      const parsedSaves = DDBDescriptions.parseSaves(flatText);
      const flatSaves = parsedSaves.filter((save) => !DDBDescriptions.isSwallowerRollAt(plainFlatText, save.index));
      const swallowerRoll = parsedSaves.find((save) => DDBDescriptions.isSwallowerRollAt(plainFlatText, save.index));
      // one save is the document's own; this only reshapes documents that describe several
      if (new Set(flatSaves.map((save) => DDBDescriptions.saveKey(save))).size >= 2) {
        const damageTexts = DDBDescriptions.saveDamageTexts(flatText);
        const scopes = flatTargetFor ? DDBDescriptions.saveScopes(flatText) : null;
        const seen = new Set<string>();
        if (primarySave) seen.add(DDBDescriptions.saveKey(primarySave));
        for (const save of flatSaves) {
          const key = DDBDescriptions.saveKey(save);
          if (seen.has(key)) continue;
          seen.add(key);
          // with no labelled sections, a save's damage is what its own sentences name: "must make
          // a DC 25 Dexterity saving throw. On a failed save, the creature takes 17 (5d6)
          // bludgeoning damage"
          const damageSection = damageTexts.get(key) ?? null;
          outlines.push(DDBActivityFactoryMixin.#multiSaveOutline({
            name: DDBActivityFactoryMixin.multiSaveFallbackName(save),
            // half on a success is the save's own ("On a successful save, a creature takes half as
            // much damage"), never another save's in the same text
            save: damageSection === null ? save : { ...save, half: DDBDescriptions.halfOnSuccess(damageSection) },
            section: null,
            damageSection,
            flatTarget: scopes && flatTargetFor
              ? DDBActivityFactoryMixin.flatSaveTarget(scopes.get(key), flatTargetFor)
              : null,
            noSpellslot,
            sectionDamage,
            targetOverrideForSection,
          }));
        }
      }
      if (swallowerRoll) outlines.push(DDBActivityFactoryMixin.#regurgitateOutline(swallowerRoll, plainFlatText));
    }

    if (outlines.length === 0) return;
    // sections are already bounded by MULTI_SAVE_MAX_SECTIONS; this caps the flat path, where a
    // long run of saves is far more likely to be a table than a set of modes
    if (sections.length === 0 && outlines.length > maxExtras) {
      logger.debug(`Skipping multi-save activity generation for ${this.name}: ${outlines.length} loose saves is a table or an enricher job`, {
        names: outlines.map((outline) => outline.name),
      });
      return;
    }

    logger.debug(`Generating ${outlines.length} additional save activities for ${this.name}`, { outlines });
    this.additionalActivities.push(...outlines);
  }

  /**
   * The swallowing monster's own roll to keep its meal down, at the end of the turn it took the
   * damage: a save it makes itself, carrying none of the feature's conditions.
   */
  static #regurgitateOutline(save: IParsedSave, text: string): IAdditionalActivityOutline {
    const start = text.lastIndexOf(".", save.index) + 1;
    const end = text.indexOf(".", save.index);
    return {
      type: ACTIVITY_TYPES.SAVE,
      name: "Regurgitate Save",
      options: {
        generateSave: true,
        generateDamage: false,
        generateActivation: true,
        generateTarget: true,
        generateRange: true,
        generateConsumption: false,
        includeBaseDamage: false,
        damageParts: [],
        noeffect: true,
        saveOverride: { ability: save.ability, dc: { calculation: save.dc.calculation, formula: save.dc.formula } },
        targetOverride: { affects: { type: "self", count: "1" } } as I5eActivityTarget,
        rangeOverride: { units: "self" } as I5eActivityRange,
        activationOverride: {
          type: "turnEnd", value: null, condition: text.slice(start, end < 0 ? undefined : end + 1).trim(),
        } as I5eActivityActivation,
      },
    };
  }

  static #multiSaveOutline({
    name, save, section, damageSection = null, flatTarget = null, noSpellslot, sectionDamage, targetOverrideForSection,
    consumption = false,
  }: {
    name: string;
    save: IParsedSave;
    section: string | null;
    /** The target a flat-text save's own sentences name; null keeps the document's. */
    flatTarget?: I5eActivityTarget | null;
    /** The text to read damage from when there is no labelled section to show as the description. */
    damageSection?: string | null;
    noSpellslot: boolean;
    sectionDamage: boolean;
    targetOverrideForSection: ((section: string) => I5eActivityTarget | null) | null;
    /** Spend what the primary activity spends: one mode of several, each a use of the feature. */
    consumption?: boolean;
  }): IAdditionalActivityOutline {
    const damageParts = !sectionDamage
      ? []
      : section
        ? DDBDescriptions.parseDamageParts(section).parts
        : damageSection ? DDBDescriptions.saveOwnDamageParts(damageSection) : [];
    const targetOverride = section && targetOverrideForSection
      ? targetOverrideForSection(section)
      : flatTarget;

    return {
      type: ACTIVITY_TYPES.SAVE,
      name,
      options: {
        // The section IS the rules text for this mode. Without it dnd5e falls back to the whole
        // document description, so every generated activity's card would repeat all the others -
        // the thing the split was meant to stop. `_generateSnippetDescription` cannot supply this:
        // it copies the PARENT's snippet, and skips NPCs outright on the reasoning that a monster
        // feature's own text already covers its one activity, which stops being true here.
        ...(section ? { data: { description: { value: section } } } : {}),
        generateSave: true,
        generateDamage: damageParts.length > 0,
        generateActivation: true,
        generateTarget: true,
        generateConsumption: consumption,
        includeBaseDamage: false,
        damageParts,
        onSave: save.half ? "half" : "none",
        saveOverride: {
          ability: save.ability,
          dc: { calculation: save.dc.calculation, formula: save.dc.formula },
        },
        ...(targetOverride ? { targetOverride } : {}),
        ...(noSpellslot ? { noSpellslot: true } : {}),
      },
    };
  }

  /** A save made again later by a creature already affected, which has no area of its own. */
  static REPEAT_SAVE = /\bat the (?:end|start) of each of (?:its|their|his|her) turns\b|\brepeats? the saving throw\b/i;

  /** A save sentence that points back at an area the text has already described. */
  static SAVE_AREA_BACKREFERENCE = /\bin (?:that|the|its) (?:area|cloud|sphere|cylinder|wall|cone|line|fog|zone|emanation|aura)\b|\bin it\b|\bthat area\b/i;

  /**
   * The area a piece of rules text names, read strictly: a shape with its size ("a 20-foot radius
   * sphere", "a 5-foot-radius geyser", "a line 30 feet long and 5 feet wide"), or the creatures
   * caught around someone before the save is asked for ("each enemy within 60 feet of the
   * medusa"). Unlike `getTarget`, "a point it can see within 120 feet of it" is where an area is
   * placed, and "one creature within 5 feet of itself" is a target, so neither is an area.
   * The radius of light an item sheds ("bright light in a 20-foot radius") is not an area unless
   * the save is taken in that light ("each creature of your choice within the Bright Light").
   * @param {string} text a sentence of rules text
   * @param {object} [options] reading options
   * @param {boolean} [options.lightIsArea] the save's own sentence is about the light
   * @returns {{ type: string; size: string; width: string } | null} the area, or null
   */
  static areaFromText(text: string, { lightIsArea = false }: { lightIsArea?: boolean } = {}): { type: string; size: string; width: string } | null {
    const dashed = text.replace(/[\u00AD]/g, "").replace(/[‐‑–—−]/g, "-");
    const clean = lightIsArea ? dashed : dashed.replace(/\blight in an? \d+[- ]foot[- ]radius/gi, "light");
    const line = (/(\d+)-foot-long,? (\d+)-foot-? ?wide line|(\d+)-foot line(?: that is (\d+) feet wide)?|line that is (\d+) feet long(?: and (\d+) feet wide)?|line (\d+) feet long(?: and (\d+) feet wide)?/i).exec(clean);
    if (line) {
      return {
        type: "line",
        size: line[1] ?? line[3] ?? line[5] ?? line[7] ?? "",
        width: line[2] ?? line[4] ?? line[6] ?? line[8] ?? "",
      };
    }
    // width first: "a 5-foot-wide, 60-foot-long line"; "a line 5 feet wide that extends out from
    // you to a creature you can see within 120 feet"
    const wideLine = (/(\d+)-foot-wide,? (\d+)-foot-long line|line (\d+) feet wide that extends[^.]*?\bwithin (\d+) feet/i).exec(clean);
    if (wideLine) {
      return { type: "line", size: wideLine[2] ?? wideLine[4] ?? "", width: wideLine[1] ?? wideLine[3] ?? "" };
    }
    // "The wall is up to 60 feet long, 10 feet high, and 5 feet thick"; "a 60-foot-long wall"
    const wall = (/\bwall\b[^.]*?\b(\d+) feet long\b(?:[^.]*?\b(\d+) (?:feet|foot) (?:thick|wide)\b)?|(\d+)-foot-long,? (?:(\d+)-foot-(?:thick|wide),? )?[^.]*?\bwall\b/i).exec(clean);
    if (wall) return { type: "wall", size: wall[1] ?? wall[3] ?? "", width: wall[2] ?? wall[4] ?? "" };
    const shaped = (/(\d+)-foot[- ]cone|(\d+)-foot cube(?! of it\b)|\b(\d+)[- ]foot[- ]radius(?: (sphere|cylinder))?|(\d+)[- ]foot[- ](sphere|cylinder|square|emanation)/i).exec(clean);
    if (shaped) {
      if (shaped[1]) return { type: "cone", size: shaped[1], width: "" };
      if (shaped[2]) return { type: "cube", size: shaped[2], width: "" };
      if (shaped[3]) {
        const type = shaped[4]?.toLowerCase() ?? DDBDescriptions.unnamedRadiusShape(clean);
        return { type, size: shaped[3], width: "" };
      }
      const type = shaped[6].toLowerCase() === "emanation" ? "radius" : shaped[6].toLowerCase();
      return { type, size: shaped[5], width: "" };
    }
    // only the words before the save is asked for: after it come where a creature lands
    // ("regurgitate all swallowed creatures, which fall prone within 15 feet"); "any number of
    // creatures it can see within 90 feet" are chosen targets, not everything in an area
    const beforeSave = clean.split(/saving throw/i)[0];
    if ((/\bnumber of (?:creatures|targets|enemies)\b|\bup to (?:\d+|one|two|three|four|five) other\b/i).test(beforeSave)) return null;
    // third-party text abbreviates the distance: "All creatures within 10 ft. of the target space"
    const around = (/\b(?:each|all|every|any|other)\b[^.]{0,60}?\b(?:creatures?|enem(?:y|ies)|targets?|characters?)\b[^.]*?\bwithin (\d+) (?:feet|ft)\b/i).exec(beforeSave);
    if (!around) return null;
    // "within 10 feet of that point" is placed where it lands; "within 10 feet of it" follows the creature
    const placed = DDBDescriptions.POINT_AREA_EXPRESSION.exec(beforeSave.slice(around.index));
    return { type: placed?.[1] === around[1] ? "sphere" : "radius", size: around[1], width: "" };
  }

  /**
   * The target a save in text without labelled sections takes from its own sentences, or null
   * to keep the document's (the save refers back to that area):
   * - a repeat save ("at the end of each of its turns") has no area;
   * - otherwise the area its own sentence names, else the one in the nearest sentence before
   *   it since the previous save (a lair action names its area, then asks for the save);
   * - "in that area" / "in it" keeps the document's area;
   * - anything else (one creature, a creature near the rubble) has no area.
   * `targetFor` supplies who is affected; the area is read by `areaFromText`.
   * @param {object | undefined} scope the save's sentence and lead-in, from `saveScopes`
   * @param {Function} targetFor reads a target from text
   * @returns {I5eActivityTarget | null} the target, or null to keep the document's
   */
  static flatSaveTarget(
    scope: { sentence: string; lead: string[] } | undefined,
    targetFor: (text: string) => I5eActivityTarget,
  ): I5eActivityTarget | null {
    if (!scope) return null;
    const base = targetFor(scope.sentence);
    const withArea = (area: { type: string; size: string; width: string } | null): I5eActivityTarget => ({
      ...base,
      template: {
        ...(base.template ?? {}),
        count: area ? "1" : "",
        contiguous: false,
        type: area?.type ?? "",
        size: area?.size ?? "",
        width: area?.width ?? "",
        // the sentence's own target can carry a cylinder's height, which the area reader does not
        height: area?.type === "cylinder" && base.template?.type === "cylinder" ? (base.template.height ?? "") : "",
        units: "ft",
      } as I5eActivityTarget["template"],
    });
    if (DDBActivityFactoryMixin.REPEAT_SAVE.test(scope.sentence)) return withArea(null);
    const lightIsArea = (/\blight\b/i).test(scope.sentence);
    const own = DDBActivityFactoryMixin.areaFromText(scope.sentence, { lightIsArea });
    if (own) return withArea(own);
    for (let i = scope.lead.length - 1; i >= 0; i--) {
      const area = DDBActivityFactoryMixin.areaFromText(scope.lead[i], { lightIsArea });
      if (area) return withArea(area);
    }
    if (DDBActivityFactoryMixin.SAVE_AREA_BACKREFERENCE.test(scope.sentence)) return null;
    return withArea(null);
  }

  // A fourth distinct release check on one item is a table, not a set of properties.
  static CHECK_MAX_EXTRAS = 3;

  /** The bare "escape DC 15" wording, which names no ability: Acrobatics or Athletics, the creature's choice. */
  static escapeDcCheck(dc: string): IParsedCheck {
    return {
      abilities: [],
      associated: ["acr", "ath"],
      dc: { calculation: "", formula: dc },
      index: 0,
      sentence: "",
      release: true,
      escape: true,
      activation: "action",
    };
  }

  /** The activity outline for a bare "escape DC N", for consumers that read no other check wording. */
  static escapeCheckOutline(dc: string): IAdditionalActivityOutline {
    return DDBActivityFactoryMixin.#checkOutline(DDBActivityFactoryMixin.escapeDcCheck(dc), "Escape Check");
  }

  /**
   * "Escape Check" for a check worded as getting out of something; otherwise the skill, or failing
   * that the ability - "Medicine Check" for the Wounding family's wound-closing roll.
   */
  static checkActivityName(check: IParsedCheck): string {
    if (check.escape) return "Escape Check";
    if (check.associated.length === 1) return `${DDBActivityFactoryMixin.#associatedLabel(check.associated[0])} Check`;
    const ability = DICTIONARY.actor.abilities.find((entry) => entry.value === check.abilities[0])?.long ?? "Ability";
    return `${ability.charAt(0).toUpperCase()}${ability.slice(1)} Check`;
  }

  static #associatedLabel(key: string): string {
    return DICTIONARY.actor.skills.find((skill) => skill.name === key)?.label
      ?? DICTIONARY.actor.proficiencies.find((entry) => entry.type === "Tool" && entry.baseTool === key)?.name
      ?? key;
  }

  /**
   * Emit one check activity per release check a document's rules text describes: the Wisdom
   * (Medicine) check that closes a Sword of Wounding's wounds, the Strength (Athletics) check that
   * frees a creature from a Net. Scenery checks - noticing, identifying, recalling - emit nothing.
   *
   * The bare "escape DC 15" wording is read too, but a sentence naming the same DC wins over it:
   * the sentence says which ability and skill the roll actually uses. Nothing is emitted when an
   * enricher already authors additional activities.
   */
  _checkActivityGeneration({
    text,
    maxExtras = DDBActivityFactoryMixin.CHECK_MAX_EXTRAS,
    bareEscape = true,
    besideEnricherExtras = false,
  }: {
    text: string;
    maxExtras?: number;
    /** false when the caller builds its own check from a bare "escape DC N" (monsters do) */
    bareEscape?: boolean;
    /** true when the caller has checked the enricher's extras build no check of their own */
    besideEnricherExtras?: boolean;
  }): void {
    if (this._checkGenerated) return;
    this._checkGenerated = true;
    if (!this.enricher.addAutoAdditionalActivities) return;
    // an enricher that authors its own extras, unless it says they sit beside the parsed ones
    if (!besideEnricherExtras && (this.enricher.additionalActivities ?? []).length > 0 && !this.enricher.keepParsedActivities) return;
    if (!text?.trim()) return;

    const seen = new Set<string>();
    const checks: IParsedCheck[] = [];
    for (const check of DDBDescriptions.parseChecks(DDBDescriptions.stripTables(text))) {
      if (!check.release) continue;
      const key = DDBDescriptions.checkKey(check);
      if (seen.has(key)) continue;
      seen.add(key);
      checks.push(check);
    }
    // read from the whole text, tables included: an escape DC can sit anywhere in the feature
    const escape = bareEscape ? text.match(/escape DC (\d+)/) : null;
    if (escape && !checks.some((check) => check.dc.formula === escape[1])) {
      checks.push(DDBActivityFactoryMixin.escapeDcCheck(escape[1]));
    }

    if (checks.length === 0) return;
    if (checks.length > maxExtras) {
      logger.debug(`Skipping check activity generation for ${this.name}: ${checks.length} release checks is a table or an enricher job`, {
        sentences: checks.map((check) => check.sentence),
      });
      return;
    }

    // Manacles carry an "Escaping" Sleight of Hand check and a "Bursting" Athletics check; a
    // shared name is legal but tells the user nothing, so a duplicate takes its skill as a suffix.
    const names = checks.map((check) => DDBActivityFactoryMixin.checkActivityName(check));
    const outlines = checks.map((check, i) => {
      const duplicate = names.filter((name) => name === names[i]).length > 1;
      const suffix = check.associated.length > 0
        ? check.associated.map((key) => DDBActivityFactoryMixin.#associatedLabel(key)).join("/")
        : DICTIONARY.actor.abilities.find((entry) => entry.value === check.abilities[0])?.long ?? "";
      const name = duplicate && suffix ? `${names[i]} (${suffix})` : names[i];
      return DDBActivityFactoryMixin.#checkOutline(check, name);
    });

    logger.debug(`Generating ${outlines.length} check activities for ${this.name}`, { outlines });
    this.additionalActivities.push(...outlines);
  }

  static #escapeHtml(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  static #checkOutline(check: IParsedCheck, name: string): IAdditionalActivityOutline {
    const longName = (key: string | undefined): string => {
      const long = DICTIONARY.actor.abilities.find((entry) => entry.value === key)?.long ?? "";
      return `${long.charAt(0).toUpperCase()}${long.slice(1)}`;
    };
    // dnd5e's check.ability is a single string. Two abilities that each name a skill leave it
    // blank and let the skill supply the ability; two bare abilities cannot be offered as a
    // choice, so the first is used and the alternative called out in the activation condition.
    const twoSkills = check.abilities.length > 1 && check.associated.length > 1;
    const ability = twoSkills ? "" : (check.abilities[0] ?? "");
    const condition = check.abilities.length > 1 && check.associated.length === 0
      ? `${longName(check.abilities[0])} or ${longName(check.abilities[1])} check, the creature's choice: switch the ability on this activity to use ${longName(check.abilities[1])}`
      : "";

    return {
      type: ACTIVITY_TYPES.CHECK,
      name,
      options: {
        // the sentence IS the rules text for this roll; without it dnd5e shows the whole item
        ...(check.sentence
          ? { data: { description: { value: `<p>${DDBActivityFactoryMixin.#escapeHtml(check.sentence)}</p>` } } }
          : {}),
        generateCheck: true,
        generateActivation: true,
        generateTarget: false,
        generateRange: false,
        generateConsumption: false,
        generateDamage: false,
        noSpellslot: true,
        activationOverride: {
          type: check.activation,
          value: check.activation === "special" ? null : 1,
          condition,
        },
        checkOverride: {
          ability,
          associated: check.associated,
          dc: { calculation: "", formula: check.dc.formula },
        },
      },
    };
  }

  _studyCheckGeneration(): void {
    const studyRegex = /takes (the|a) Study action to examine/i;
    const match = this.ddbDefinition.description.match(studyRegex);
    if (match) {
      this.additionalActivities.push({
        type: ACTIVITY_TYPES.CHECK,
        name: `Study Check`,
        options: {
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          noSpellslot: true,
          checkOverride: {
            "associated": [
              "inv",
            ],
            "ability": "",
            "dc": {
              "calculation": "spellcasting",
              "formula": "",
            },
          },
          activationOverride: {
            "type": "special",
            "override": true,
            "condition": "Study Action to Investigate",
          },
          rangeOverride: {
            units: "any",
            "override": true,
          },
          targetOverride: {
            affects: {
              "type": "self",
            },
            "override": true,
          },
          durationOverride: {
            "units": "inst",
            "override": true,
          },
        },
      });
    }
  }

}
