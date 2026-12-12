import { DICTIONARY } from "../../../config/_module";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const STATUSES = DICTIONARY.effects.statuses;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const ACTIVITY_TYPES = DICTIONARY.parsing.activity.types;

export { };


// ---------------------------------------------------------------------------
// Type definitions for DDBEnricherData
// ---------------------------------------------------------------------------


// -- Damage Parts -----------------------------------------------------------

global {

  // Construct-signature for enricher class-maps (ENRICHERS / FALLBACK_ENRICHERS / GENERIC_ENRICHERS).
  // DDBEnricherData is abstract, so `typeof DDBEnricherData` is not newable. we use a construct signature
  // matching the base constructor `{ ddbEnricher }`, which concrete subclasses are assignable to.
  // The type parameter narrows the enricher a map's entries are constructed with, so enricher-specific
  // data classes (e.g. DDBEnricherData<DDBClassFeatureEnricher>) fit their owning enricher's maps.
  export type EnricherConstructor<T extends TDDBEnricher = TDDBEnricher> = new (args: { ddbEnricher: T }) => DDBEnricherData;

  // Typed view over a two-deep enricher namespace (e.g. ClassEnrichers, MonsterEnrichers)
  // indexed by runtime strings; `| undefined` keeps missing-key guards honest.
  export type TEnricherGroupMap = Record<string, Record<string, EnricherConstructor | undefined> | undefined>;

  export type IDDBActivityType = typeof ACTIVITY_TYPES[keyof typeof ACTIVITY_TYPES];

  // -- Summon Profile Keys ----------------------------------------------------

  export interface IDDBSummonProfileKeyLevel {
    min?: number | null;
    max?: number | null;
  }

  export interface IDDBSummonProfileKey {
    name: string;
    count: number | string;
    level?: IDDBSummonProfileKeyLevel;
  }

  // -- Summons Configuration --------------------------------------------------


  export interface IDDBSummonsData {
    match?: IDDBSummonsMatch;
    bonuses?: IDDBSummonsBonuses;
    /** The summoned creature's temporary hit points, rolled with the summoner's data (dnd5e 5.3+). */
    tempHP?: string;
  }

  // -- Activity Parent Lookup -------------------------------------------------

  export interface IDDBActivityParentLookup extends Partial<IDDBActivityData> {
    lookupName: string;
  }

  // Fields omitted from the lookup are derived at apply time: name from the
  // activity's resolved name, type from the owning parser. `true` derives both.
  export interface IDDBActivitySnippetLookup {
    name?: string;
    type?: IActionTypes;
    // Pull this named section out of the owning document's snippet/description instead of
    // looking up a sibling DDB action. For activities whose name has no textual relation to
    // the section describing them - Chef's "Eat Treat" is described by "Bolstering Treats".
    section?: string;
    // Read `section` from this other class feature's text rather than the owning document's,
    // for activities whose rules are printed under a later feature (Armor Model's level 15
    // riders are described by Perfected Armor).
    feature?: string;
  }

  // -- Activity Data (main getter) --------------------------------------------

  export interface IDDBActivityData {
    name?: string;
    id?: string;
    type?: string;
    /**
     * Apply this primary-activity hint to the document's first activity only. Without it the
     * hint also lands on every activity the parser generates beside it (multi-save extras).
     */
    primaryOnly?: boolean;
    parent?: IDDBActivityParentLookup[];
    useActivitySnippet?: true | IDDBActivitySnippetLookup;

    // Consume targets
    noConsumeTargets?: boolean;
    addItemConsume?: boolean;
    itemConsumeTargetName?: string;
    itemConsumeValue?: string | number;
    addScalingMode?: "" | "amount" | "level" | string;
    addScalingFormula?: string;

    addActivityConsume?: boolean;
    activityConsumeValue?: string | number;
    addActivityScalingMode?: "" | "amount" | "level" | string;
    addActivityScalingFormula?: string;

    addSpellSlotConsume?: boolean;
    removeSpellSlotConsume?: boolean;
    noSpellslot?: boolean;
    spellSlotConsumeTarget?: string;
    spellSlotConsumeValue?: string | number;
    addSpellSlotScalingMode?: "" | "amount" | "level" | string;
    addSpellSlotScalingFormula?: string;

    additionalConsumptionTargets?: I5eConsumptionTarget[];
    addConsumptionScalingMax?: string | number;

    // Targeting
    targetType?: string;
    targetCount?: string | number;
    targetChoice?: boolean;
    targetSelf?: boolean;
    rangeSelf?: boolean;
    rangeType?: string;
    rangeValue?: number | null;
    rangeSpecial?: string;
    noTemplate?: boolean;
    overrideTemplate?: boolean;
    overrideTarget?: boolean;
    overrideRange?: boolean;

    // Region display
    /**
     * The Region Display for the regions this activity places, replacing the default picked from
     * its damage and statuses: a profile id such as "status-restrained", or a profile plus field
     * overrides for a look of its own.
     */
    display?: string | (IRegionDisplayFlag & { profile: string });

    // Activation
    activationType?: TActivationCost;
    activationValue?: number;
    activationCondition?: string;
    overrideActivation?: boolean;

    // MIDI reaction helpers
    midiManualReaction?: boolean;
    midiDamageReaction?: boolean;
    midiHealingReaction?: boolean;
    midiSaveReaction?: boolean;
    midiUseCondition?: string;
    /**
     * midi-qol runs an item's other compatible activities (saves, damage, utilities) after each
     * attack hit with it; false keeps this one off that path. Written whether or not midi is active.
     */
    midiOtherActivityCompatible?: boolean;

    // Visibility
    /**
     * Hide the activity until the item is attuned (dnd5e derives requireAttunement from it), or with
     * false show it unattuned despite the attunement default an attunement item's activities get.
     */
    requireMagic?: boolean;

    // Attack
    flatAttack?: string;

    // Damage
    removeDamageParts?: boolean;
    damageParts?: I5eDamagePart[];
    allowCritical?: boolean;

    // Restrictions
    allowMagical?: boolean;
    noeffect?: boolean;
    /** links only the effects that name this activity (activityMatch, activitiesMatch or a type match) */
    namedEffectsOnly?: boolean;

    // Data merge & function
    data?: Partial<I5eActivity>;
    func?: (params: { activity: any }) => void | Promise<void>;

    // Summons
    profileKeys?: IDDBSummonProfileKey[];
    summons?: IDDBSummonsData;

    // Spell parsing flags
    addSingleFreeUse?: boolean;
    addSingleFreeRecoveryPeriod?: TLimitedUsePeriod;
    additionalDamageIncludeBase?: boolean;
    stopHealSpellActivity?: boolean;
    splitDamage?: boolean;
    addSpellUuid?: string;
    /** Fall back to the other ruleset's printing when the feature's ruleset has none (Snare is 2014 only). */
    addSpellUuidAnyRules?: boolean;
  }

  // -- Activity Shapes (data/ActivityShapes.ts) -------------------------------

  /** An activity's own duration; `value` and `special` default to "", `override` to true. */
  interface IActivityDurationShape {
    units: TDurationUnit;
    value?: string | null;
    special?: string;
    /** omitted from the shape unless given */
    concentration?: boolean;
    /** what ends the effects the activity applies; omitted from the shape unless given */
    expiry?: T5eEffectExpiry | null;
    override?: boolean;
  }

  /** Some of an activity's duration fields, merged over the parsed duration (`durationPatch`). */
  type TActivityDurationPatch = Partial<IActivityDurationShape>;

  /** An activity's own range; `value` defaults to null, `special` to "", `override` to true. */
  interface IActivityRangeShape {
    units: TDistanceUnit;
    value?: string | number | null;
    special?: string;
    override?: boolean;
  }

  type TActivityRangePatch = Partial<IActivityRangeShape>;

  /** An activity's own activation; `value` defaults to null, `condition` to "", `override` to true. */
  interface IActivityActivationShape {
    type: TActivationCost;
    value?: number | null;
    condition?: string;
    override?: boolean;
  }

  type TActivityActivationPatch = Partial<IActivityActivationShape>;

  /** A utility activity's roll; `name` defaults to "", `prompt` to false, `visible` to true. */
  interface IActivityRollShape {
    formula: string;
    name?: string;
    prompt?: boolean;
    visible?: boolean;
  }

  type TActivityRollPatch = Partial<IActivityRollShape>;

  /** A recovery entry; `type` defaults to "recoverAll", `formula` to "" ("6" on a recharge). */
  interface IUsesRecoveryShape {
    period: TLimitedUsePeriod;
    type?: "recoverAll" | "loseAll" | "formula";
    formula?: string;
  }

  /**
   * Limited uses, an activity's or the item's own. With a `period` they recover on it
   * (`recoverAll` unless `type` says otherwise), with `recovery` on each entry; with neither they
   * never recover. `spent` defaults to 0.
   */
  interface ILimitedUsesShape {
    max: string;
    spent?: number | null;
    period?: TLimitedUsePeriod;
    type?: "recoverAll" | "loseAll" | "formula";
    formula?: string;
    recovery?: IUsesRecoveryShape[];
    autoDestroy?: boolean;
    override?: boolean;
  }

  /** The stored uses fields, any of them, written as given. */
  interface ILimitedUsesPatch {
    spent?: number | null;
    max?: string;
    recovery?: Partial<IUsesRecoveryShape>[];
    autoDestroy?: boolean;
    override?: boolean;
  }

  /** A save; a fixed `dc` formula, a `calculation` ("spellcasting", an ability key), or both. */
  type TActivitySaveShape = { ability: string | string[] } & (
    | { dc: string | number; calculation?: string }
    | { calculation: string; dc?: string | number }
  );

  /** Any of a save's fields, each written only when given. */
  interface IActivitySavePatch {
    ability?: string | string[];
    calculation?: string;
    dc?: string | number;
  }

  /**
   * A check; every field optional. `associated` takes one skill or tool id or several, `dc` a fixed
   * formula and `calculation` "spellcasting" or an ability key. No `dc` and no `calculation` is a
   * check that shows no DC. `bonus` and `visible` are written only when given.
   */
  interface IActivityCheckShape {
    ability?: string;
    associated?: string | string[];
    calculation?: string;
    dc?: string | number;
    /** a formula added to the roll, resolved against the owning actor's roll data */
    bonus?: string;
    /** false hides the chat card's check button from players */
    visible?: boolean;
  }

  /**
   * An attack's fields, each optional: `type` "melee" or "ranged" and `classification` "weapon",
   * "spell" or "unarmed" are dnd5e's `type.value` and `type.classification`;
   * `criticalThreshold` is `critical.threshold`. A blank ability lets dnd5e pick from the abilities
   * the item and classification allow.
   */
  interface IActivityAttackShape {
    ability?: T5eActivityAttackAbility;
    bonus?: string;
    flat?: boolean;
    type?: "" | "melee" | "ranged" | string;
    classification?: "" | "weapon" | "spell" | "unarmed" | string;
    criticalThreshold?: number;
  }

  /** An attack shorthand's fields: the shorthand sets the type and classification. */
  type TAttackShorthandShape = Omit<IActivityAttackShape, "type" | "classification">;

  /**
   * The damage fields a `damagePatch()` writes: `onSave` "half", "none" or "full" (save activities),
   * `includeBase` (attack activities: add the item's own damage), `critical` and `criticalBonus` are
   * dnd5e's `critical.allow` (damage activities) and `critical.bonus`.
   */
  interface IActivityDamageShape {
    parts?: Partial<I5eDamagePart>[];
    onSave?: "half" | "none" | "full" | string;
    includeBase?: boolean;
    critical?: boolean;
    criticalBonus?: string;
  }

  /** An enchant activity's `enchant` block: `self` enchants the activity's own item, with no item to pick. */
  interface IActivityEnchantShape {
    self?: boolean;
  }

  /**
   * Which items an enchant activity can enchant: an item `type` ("weapon", "equipment", "" for any),
   * its `categories` (weapon or equipment types such as "simpleM", "natural" or "shield") and item
   * `properties`; `allowMagical` lets it enchant an item that is already magical.
   */
  interface IEnchantRestrictionsShape {
    type?: "" | "weapon" | "equipment" | string;
    categories?: string[];
    properties?: string[];
    allowMagical?: boolean;
  }

  /** A restrictions shorthand's fields: the shorthand sets the item type. */
  type TEnchantRestrictionsShorthandShape = Omit<IEnchantRestrictionsShape, "type">;

  /**
   * A cast activity's `spell` block: the spell's `uuid`, the casting `ability` ("" uses the actor's
   * spellcasting ability), the `level` it is cast at, the components it needs (`properties`), and
   * whether it shows in the spellbook. `challengeAttack` / `challengeSave` are dnd5e's
   * `challenge.attack` / `challenge.save` (a fixed attack bonus and save DC), used only when
   * `challengeOverride` is set.
   */
  interface IActivitySpellShape {
    uuid?: string;
    ability?: string;
    level?: number | null;
    properties?: I5eActivityCastSpellProperties[];
    spellbook?: boolean;
    challengeAttack?: string;
    challengeSave?: string;
    challengeOverride?: boolean;
  }

  /**
   * The visibility fields a `visibilityPatch()` writes: the activity shows only from `minLevel` to
   * `maxLevel` (null for no limit) in the `identifier` class (character level without one), and only
   * once the item is attuned or identified. `requireMagic` is the activity hint field, not this.
   */
  interface IActivityVisibilityShape {
    identifier?: string;
    minLevel?: number | null;
    maxLevel?: number | null;
    requireAttunement?: boolean;
    requireIdentification?: boolean;
  }

  /** A summon activity's `summon` block: `mode` "" summons the profiles by actor, "cr" by challenge rating; `prompt` asks before placing. */
  interface IActivitySummonShape {
    mode?: "" | "cr" | string;
    prompt?: boolean;
  }

  /**
   * One summon profile: `count` creatures of `uuid` (by actor) or of `cr` / `types` (by challenge
   * rating), offered from `minLevel` to `maxLevel` (class level with a visibility identifier,
   * character level otherwise).
   */
  interface ISummonProfileShape {
    count?: string;
    cr?: string;
    minLevel?: number | null;
    maxLevel?: number | null;
    name?: string;
    types?: TCreatureTypes[];
    uuid?: string;
  }

  /**
   * A transform activity's `transform` block: `mode` "cr" picks a form by challenge rating, "" by
   * the profiles' actors, "form" from the linked effects; `customize` uses the activity's own
   * settings rather than the preset's. A class identifier goes in `visibility`, not here.
   */
  type TActivityTransformShape = Omit<I5eActivityTransform, "identifier">;

  /** An activity's chat description: `chatFlavor` text and the dnd5e 6 `value` HTML. */
  type TActivityDescriptionShape = NonNullable<I5eActivityBase["description"]>;

  /**
   * One transform profile: the actor `uuid` (or a "Name#ddbId" `name` the profile resolver reads),
   * or the `cr`, `types`, `sizes` and `movement` limits, offered from `minLevel` to `maxLevel`.
   */
  interface ITransformProfileShape {
    cr?: string;
    minLevel?: number | null;
    maxLevel?: number | null;
    movement?: TMovementTypes[];
    name?: string;
    sizes?: TActorSizes[];
    types?: TCreatureTypes[];
    uuid?: string;
  }

  /**
   * A consumption target's own scaling: `scalingMode` "amount" scales the cost, "level" scales the
   * spell slot's level; `scalingFormula` sets the increment each step adds.
   */
  interface IConsumeTargetScalingShape {
    scalingMode?: "" | "amount" | "level" | string;
    scalingFormula?: string;
  }

  /** One consumption target: `target` is blank for the activity's or item's own uses, `value` "1" by default. */
  interface IConsumeTargetShape extends IConsumeTargetScalingShape {
    type: "activityUses" | "itemUses" | "material" | "hitDice" | "spellSlots" | "attribute";
    target?: string;
    value?: string | number;
  }

  /**
   * A consumption block. `scaling` is the slider that spends more: false (or absent) none, true with
   * no maximum, a formula ("9") up to that maximum. `spellSlot` is dnd5e's "consume a spell slot" toggle.
   */
  interface IActivityConsumptionShape {
    targets?: I5eConsumptionTarget[];
    scaling?: boolean | string;
    spellSlot?: boolean;
  }

  /** An area template's fields, each optional: the shape activityTemplate() and templatePatch() take. */
  type TActivityTemplateShape = NonNullable<I5eSystemTargetData["template"]>;

  /**
   * An activity's own target; `count` defaults to "", `choice` to false, `special` to "",
   * `override` to true. `template` fields are laid over an empty template.
   */
  interface IActivityTargetShape {
    type: TTarget;
    count?: string;
    choice?: boolean;
    special?: string;
    template?: NonNullable<I5eSystemTargetData["template"]>;
    /** omitted from the shape unless given */
    prompt?: boolean;
    override?: boolean;
  }

  type TActivityTargetPatch = Partial<IActivityTargetShape>;

  // -- Magical Bonus ----------------------------------------------------------

  export interface IDDBMagicalBonus {
    nameAddition?: string | null;
    bonus?: string | number | null;
    mode?: TActiveEffectChangeType;
    makeMagical?: boolean;
  }

  // -- Trick Weapons ----------------------------------------------------------

  /** One form of a trick weapon (item/_TrickWeapon.ts): the weapon stats that form imports with. */
  export interface ITrickWeaponForm {
    /** shown in the name while the form is active, e.g. "Maul" */
    label: string;
    typeValue: string;
    /** a dnd5e base item key, or "" for a book-only base weapon (Steinhardt's Cleaver) */
    baseItem: string;
    number: number;
    denomination: number;
    /** a flat damage bonus, the only damage of a Blowgun */
    bonus?: string;
    damageType: string;
    versatile?: { number: number; denomination: number } | null;
    /** weapon properties without "mgc", which the magic bonus adds */
    properties: string[];
    mastery: string;
    range: { value: number; long?: number | null; reach?: number | null };
    attackType: "melee" | "ranged";
    /** the rules of a weapon with the Special property, which live in its description */
    special?: string;
  }

  // -- Macro Change Inputs ----------------------------------------------------

  export interface IDDBMacroChange {
    macroValues?: string;
    macroType?: TDDBMacroType;
    macroName?: string;
    keyPostfix?: string;
    priority?: number;
    ddbFunctions?: boolean | null;
    functionCall?: string | null;
    functionParams?: string;
  }

  export interface IDDBOnUseMacroChange {
    macroPass: string;
    macroType?: TDDBMacroType;
    macroName?: string;
    document?: any;
    priority?: number;
    macroParams?: string;
    functionCall?: string | null;
    functionParams?: string;
  }

  export interface IDDBDamageBonusMacroChange {
    macroType?: TDDBMacroType;
    macroName?: string;
    document?: any;
    priority?: number;
    functionCall?: string | null;
  }

  export interface IDDBTargetUpdateMacroChange {
    macroPass?: string;
    macroType?: TDDBMacroType;
    macroName?: string;
    document: TDDBImporterDocument;
    priority?: number;
    macroParams?: string;
    functionCall?: string | null;
    functionParams?: string;
  }

  export interface IDDBMidiOptionalChange {
    name: string;
    priority?: number;
    data: Record<string, string | number>;
  }

  export interface IDDBOptionalMacroChange {
    optionPostfix: string;
    macroPass?: string | null;
    macroType?: TDDBMacroType;
    macroName?: string;
    document?: any;
    priority?: number;
    macroParams?: string;
    functionCall?: string | null;
    functionParams?: string;
  }

  // -- Effect Options ---------------------------------------------------------
  interface IDDBEffectOptions {
    description?: string;
    /**
     * Counted duration in seconds, the only counted unit generated effects carry (rounds and
     * turns are never emitted, see AutoEffects). A positive number replaces the host document's
     * own duration; null or 0 clears it so the effect has no counted duration; undefined
     * inherits the host duration.
     */
    durationSeconds?: number | null;
    transfer?: boolean;
    disabled?: boolean;
    expiry?: T5eEffectExpiry | null;
    showIcon?: TEffectShowIcon;
    /**
     * Explicit `system.magical` for the effect. Leave undefined to inherit the document rule
     * (spells, scrolls and `mgc` items mark their effects magical, see AutoEffects.markMagical);
     * set false for a mundane rider on a magical source, such as a weapon-mastery condition.
     */
    magical?: boolean;
  }

  // -- Aura Effects -----------------------------------------------------------

  type IDDBAuraEffects = Record<string, any>;

  // -- Effect Hint ------------------------------------------------------------

  interface IDDBEffectHint {
    // Creation control
    noCreate?: boolean;
    raw?: Record<string, any>;
    type?: string;

    // Naming & data
    name?: string;
    img?: string;
    data?: I5eEffectData;
    options?: IDDBEffectOptions;

    // Changes
    changes?: IActiveEffectChangeData[];
    changesOverwrite?: boolean;
    /** Changes on `token.*` keys (light, sight, detectionModes, texture...), applied natively by Foundry. */
    tokenChanges?: IActiveEffectChangeData[];
    tokenMagicChanges?: IActiveEffectChangeData[];
    midiChanges?: IActiveEffectChangeData[];
    daeChanges?: IActiveEffectChangeData[];
    /** changes only injected when automated-conditions-5e is active */
    ac5eChanges?: IAC5eActiveEffectChangeData[];

    // DAE
    daeStackable?: string;
    /** DAE-only trigger tokens (1Attack, isSave...). Turn-edge expiry is declared with `options.expiry`. */
    daeSpecialDurations?: TDAEOnlySpecialDuration[];

    // Status effects
    statuses?: typeof STATUSES;
    riderStatuses?: string[];

    // Activity matching
    activityMatch?: string;
    activitiesMatch?: string[];
    /**
     * Link by activity type, in preference order: the first listed type with an eligible activity
     * wins and every eligible activity of that type is linked. Combines with activityMatch /
     * activitiesMatch (both must pass). For parser-built activities, whose names follow the
     * source's section labels and so cannot be predicted by the enricher.
     */
    activityTypesMatch?: IDDBActivityType[];
    /** Activity ids this hint never links, e.g. an enricher's own sibling of a matched type. */
    activityIdsExclude?: string[];
    /** Link the effect to its activity with `onSave: true` so it applies even when the target saves. */
    onSave?: boolean;
    ignoreTransfer?: boolean;

    // MIDI
    midiProperties?: Record<string, any>;
    midiOptionalChanges?: IDDBMidiOptionalChange[];
    optionalMacroChanges?: IDDBOptionalMacroChange[];
    onUseMacroChanges?: IDDBOnUseMacroChange[];
    macroChanges?: IDDBMacroChange[];
    targetUpdateMacroChanges?: IDDBTargetUpdateMacroChange[];
    damageBonusMacroChanges?: IDDBDamageBonusMacroChange[];

    // Auras
    auraeffects?: IDDBAuraEffects;
    /**
     * Build the effect as a standalone document in the effects compendium instead of
     * embedding it on the item, so region behaviors can reference it by name (as the
     * dnd5e SRD does with its effects pack). See BehaviorHelper.applyEffect.
     */
    standalone?: boolean;
    /**
     * With `standalone`: the string the compendium id is derived from instead of
     * "<document name> <effect name>", for an effect several documents share (the evolved
     * item property enchantments). Unlike the default id, a key is not split by ruleset
     * (see DDBEffectImporter.standaloneEffectId), so include the ruleset in the key when the
     * 2014 and 2024 versions of the shared effect differ.
     */
    standaloneKey?: string;
    /**
     * Stamp `replacement: "origin"` on changes whose value carries roll data, so caster-derived
     * formulas (@prof, @abilities.cha.mod, @scale...) resolve against the origin activity's actor
     * when the effect is applied to another actor, by an activity or by a region.
     */
    originReplacement?: boolean;

    // Enchant
    magicalBonus?: IDDBMagicalBonus;
    descriptionHint?: boolean | string;

    // Module conditional flags
    daeOnly?: boolean;
    daeNever?: boolean;
    ac5eOnly?: boolean;
    ac5eNever?: boolean;
    midiOnly?: boolean;
    midiNever?: boolean;
    auraeffectsOnly?: boolean;
    auraeffectsNever?: boolean;

    // Function
    func?: (params: { effect: any }) => void | Promise<void>;
  }

  // -- Override Data ----------------------------------------------------------

  interface IDDBOverrideData {
    noTemplate?: boolean;
    removeDamage?: boolean;
    rangeSelf?: boolean;
    replaceActivityUses?: boolean;
    descriptionSuffix?: string;
    ddbMacroDescription?: boolean;
    // keep the consumption targets and uses recovery already on the document in the
    // world, and skip resource linking for it entirely
    retainResourceConsumption?: boolean;
    ignoredConsumptionActivities?: string[];
    noConsumeTargetActivities?: string[];
    // when resource linking attaches this document to a parent pool, push the parent
    // link ALONGSIDE the activity's own consumption targets instead of replacing them.
    // this does not retain uses; see retainUseSpent / retainActivityUseSpent
    retainOriginalConsumption?: boolean;
    // stop resource linking blanking system.uses (both spent and max) on this document
    retainChildUses?: boolean;
    // carry system.uses.spent over from the previously imported document
    retainUseSpent?: boolean;
    // carry activity level uses.spent over from the previously imported document.
    // true covers every activity with its own uses, an array selects them by name
    retainActivityUseSpent?: boolean | string[];
    uses?: I5eSystemLimitedUses | I5eConsumableUses;
    // the item's uses are the enricher's own pool (a firearm's magazine): a per-spell item's casts
    // take their own uses without moving the activities that spend the pool onto uses of their own
    itemUsesPool?: boolean;
    // drinks and other uses take one from the stack's quantity instead of spending the item's use,
    // and the item stays at quantity 0 so its follow-up activities outlive the last one
    spendOwnQuantity?: boolean;
    // the activity that spends the item applies a plain effect named for the item, so the drinker
    // or target can track how long it lasts; defaults on for consumables kept at quantity 0, and is
    // dropped wherever the spending activity already applies an effect of its own
    trackingEffect?: boolean;
    // To Do add a data object here with flags
    data?: Record<string, any>;
    midiManualReaction?: boolean;
    midiDamageReaction?: boolean;
    func?: (params: { enricher: any }) => void | Promise<void>;
  }

  // -- Additional Activities --------------------------------------------------

  export interface IDDBActivityAction {
    name: string;
    type: IActionTypes;
    isAttack?: boolean | null;
    rename?: string[] | null;
    // DDB action ids are numbers; some hand-written hints use strings
    id?: string | number | null;
    activityKeysLimited?: string[] | null;
  }

  export interface IDDBActivityInit {
    name: string;
    type: IDDBActivityType;
    id?: string | null;
  }

  export interface IDDBAdditionalActivity {
    // Pattern 1: Duplicate existing activity
    duplicate?: boolean;

    // Pattern 2: Build from DDB action
    action?: IDDBActivityAction;

    // Pattern 3: Build from scratch
    init?: IDDBActivityInit;
    build?: IDDBActivityBuild;

    // Common
    id?: string | null;
    overrides?: IDDBActivityData;
  }

  /**
   * The JSON parameters of the generic Maximum Damage macro (macros/generics/maximumDamage.js);
   * every key is optional and documented in the macro.
   */
  export interface IDDBMaximumDamageParameters {
    title?: string;
    description?: string;
    sources?: { type: string; subtypes?: string[] }[];
    activityTypes?: string[];
    damageTypes?: string[];
    maxSpellLevel?: number;
    thisItem?: boolean;
  }

  // -- Document Stub ----------------------------------------------------------

  export interface IDDBDocumentStub {
    stopDefaultActivity?: boolean;
    replaceDefaultActivity?: boolean;
    data?: Record<string, any>;
    documentType?: T5eInventoryTypes | TFeatureType | "spell";
    parsingType?: string;
    systemType?: {
      value: string;
      baseItem?: string;
    };
    copySRD?: {
      name: string;
      type: string;
      uuid?: string;
    };
  }

  // -- Item Macro -------------------------------------------------------------

  export interface IDDBItemMacro {
    type?: TDDBMacroType;
    name?: string;
    macroType?: TDDBMacroType;
    macroName?: string;
  }

  // -- Set MIDI On Use Macro Flag ---------------------------------------------

  export interface IDDBSetMidiOnUseMacroFlag {
    type?: TDDBMacroType;
    name?: string;
    macroType?: TDDBMacroType;
    macroName?: string;
    triggerPoints?: string[];
    functionCall?: string | null;
  }

  // -- Macro Description Data -------------------------------------------------

  export interface IDDBMacroDescriptionData {
    name: string;
    type: string;
    label?: string;
    parameters?: string;
  }
}
