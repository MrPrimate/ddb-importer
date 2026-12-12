/**
 * Builders for the dnd5e activity data blocks enrichers write by hand: activation, duration, range,
 * roll, uses, save, check, target, template, consumption, attack, damage, enchant, cast spell, visibility, summon, transform, description and teleport. Each returns a fresh dnd5e-shaped object, usable inside an activity
 * hint's `data`, as a `build.*Override` value, or in parser code, so a change to dnd5e's activity
 * data model is made here rather than in every enricher.
 *
 * Activation, duration, range and target default to `override: true`. dnd5e's `_setOverride` lays
 * a spell's own activation, duration, range and target (and a weapon's range, and a cast spell's
 * blocks on a cast activity) over any activity block without it, so a block an enricher writes is
 * the activity's own unless the caller passes `override: false`.
 *
 * Imports nothing: it sits in DDBEnricherData's leaf-only import closure.
 */

export function activityActivation({
  type, value = null, condition = "", override = true,
}: IActivityActivationShape): I5eActivityActivation {
  return { type, value, condition, override };
}

/**
 * Only the activation fields given, nothing defaulted, for a block in `overrides.data`, which is
 * merged over the parsed activation: the fields left out keep their parsed values.
 */
export function activationPatch(fields: TActivityActivationPatch): I5eActivityActivation {
  return definedFields({ ...fields });
}

/** One action, the activity's own. */
export function actionActivation(condition = ""): I5eActivityActivation {
  return activityActivation({ type: "action", value: 1, condition });
}

/** One bonus action, the activity's own. */
export function bonusActivation(condition = ""): I5eActivityActivation {
  return activityActivation({ type: "bonus", value: 1, condition });
}

/** One reaction, the activity's own; `condition` is its trigger. */
export function reactionActivation(condition = ""): I5eActivityActivation {
  return activityActivation({ type: "reaction", value: 1, condition });
}

/** A special activation described by `condition` ("While raging", "When you hit a creature"). */
export function specialActivation(condition = ""): I5eActivityActivation {
  return activityActivation({ type: "special", condition });
}

/** The empty template dnd5e stores on a target with no area. */
export function emptyTargetTemplate(): NonNullable<I5eSystemTargetData["template"]> {
  return { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" };
}

/** An area template with every stored field written, the fields given laid over an empty template. */
export function activityTemplate(fields: TActivityTemplateShape = {}): NonNullable<I5eSystemTargetData["template"]> {
  return { ...emptyTargetTemplate(), ...definedFields({ ...fields }) };
}

/**
 * Only the template fields given, nothing defaulted, for a template merged over the parsed one
 * (`{ size: "20" }` keeps the parsed type) inside a `targetPatch()`. With no fields it is the empty
 * `{}` a helper's own target option uses to carry no template of its own.
 */
export function templatePatch(fields: TActivityTemplateShape = {}): NonNullable<I5eSystemTargetData["template"]> {
  return definedFields({ ...fields });
}

export function activityDuration({
  units, value = "", special = "", concentration, expiry, override = true,
}: IActivityDurationShape): I5eActivityDuration {
  return {
    value,
    units,
    special,
    ...(concentration === undefined ? {} : { concentration }),
    ...(expiry === undefined ? {} : { expiry }),
    override,
  };
}

/** The fields of `fields` that are not undefined. */
function definedFields<T extends object>(fields: T): T {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as T;
}

/**
 * Only the duration fields given, nothing defaulted, for a block in `overrides.data`, which is
 * merged over the parsed duration: the fields left out keep their parsed values (a parsed `special`,
 * or no `override`, so a spell's own duration still applies).
 */
export function durationPatch(fields: TActivityDurationPatch): I5eActivityDuration {
  return definedFields({ ...fields });
}

/** An instantaneous duration, the activity's own. */
export function instantDuration(): I5eActivityDuration {
  return activityDuration({ units: "inst" });
}

/** A special duration described by `special` ("Until you finish a Long Rest"). */
export function specialDuration(special: string): I5eActivityDuration {
  return activityDuration({ units: "spec", special });
}

/** A permanent duration, the activity's own. */
export function permanentDuration(): I5eActivityDuration {
  return activityDuration({ units: "perm" });
}

export function activityRange({
  units, value = null, special = "", override = true,
}: IActivityRangeShape): I5eActivityRange {
  return { value, units, special, override };
}

/**
 * Only the range fields given, nothing defaulted, for a block in `overrides.data` (merged over the
 * parsed range) or a `rangeOverride` the parser takes whole: the fields left out keep their parsed
 * values, or stay unset.
 */
export function rangePatch(fields: TActivityRangePatch): I5eActivityRange {
  return definedFields({ ...fields });
}

/** The user's own space. */
export function selfRange(): I5eActivityRange {
  return activityRange({ units: "self" });
}

export function touchRange(): I5eActivityRange {
  return activityRange({ units: "touch" });
}

/** A range described by `special` ("the creature hit", "a creature you can see"). */
export function specialRange(special: string): I5eActivityRange {
  return activityRange({ units: "spec", special });
}

/** A distance in feet. */
export function feetRange(value: string | number): I5eActivityRange {
  return activityRange({ units: "ft", value });
}

/**
 * Only the roll fields given, nothing defaulted, for a block in `overrides.data` (merged over the
 * parsed roll) or a `rollOverride` the parser takes whole.
 */
export function rollPatch(fields: TActivityRollPatch): I5eActivityRoll {
  return definedFields({ ...fields });
}

export function activityRoll({
  formula, name = "", prompt = false, visible = true,
}: IActivityRollShape): I5eActivityRoll {
  return { prompt, visible, formula, name };
}

/**
 * One recovery entry, `recoverAll` unless `type` says otherwise. A recharge without a formula gets
 * dnd5e's "6": dnd5e fills in only a missing formula, and rolls a stored "" against NaN.
 */
function usesRecovery({ period, type = "recoverAll", formula }: IUsesRecoveryShape): I5eSystemLimitedUsesRecovery {
  return { period, type, formula: formula ?? (period === "recharge" ? "6" : "") };
}

/**
 * Limited uses, for an activity or for the item itself (`override.uses`, `system.uses`): dnd5e
 * stores both in the same shape. They recover on `period` (one entry), or on each `recovery` entry;
 * with neither they never recover. `autoDestroy` is a consumable's. `override` is the importer's own
 * marker, which dnd5e's uses field does not store: activity uses need no `override` to apply.
 */
export function limitedUses(shape: ILimitedUsesShape & { autoDestroy: boolean }): I5eConsumableUses;
export function limitedUses(shape: ILimitedUsesShape): I5eSystemLimitedUses;
export function limitedUses({
  max, spent = 0, period, type, formula, recovery, autoDestroy, override,
}: ILimitedUsesShape): I5eSystemLimitedUses | I5eConsumableUses {
  const entries = recovery ?? (period ? [{ period, type, formula }] : []);
  return {
    spent,
    max,
    recovery: entries.map(usesRecovery),
    ...(autoDestroy === undefined ? {} : { autoDestroy }),
    ...(override === undefined ? {} : { override }),
  };
}

/**
 * Only the uses fields given, nothing defaulted, for a block that is merged over parsed uses or
 * deliberately leaves a field unset (no `spent`, so the parsed count is kept).
 */
export function usesPatch(fields: ILimitedUsesPatch): I5eSystemLimitedUses {
  return definedFields({ ...fields }) as I5eSystemLimitedUses;
}

export function activitySave(shape: TActivitySaveShape): I5eActivitySave {
  return {
    ability: Array.isArray(shape.ability) ? [...shape.ability] : [shape.ability],
    dc: {
      calculation: shape.calculation ?? "",
      formula: shape.dc === undefined ? "" : `${shape.dc}`,
    },
  };
}

/**
 * Only the save fields given, nothing defaulted, for a block merged over the parsed save (keeping
 * its DC or its abilities) or a `saveOverride` that leaves `calculation` to dnd5e's "initial".
 */
export function savePatch({ ability, calculation, dc }: IActivitySavePatch): I5eActivitySave {
  const dcFields = definedFields({ calculation, formula: dc === undefined ? undefined : `${dc}` });
  return definedFields({
    ability: ability === undefined ? undefined : Array.isArray(ability) ? [...ability] : [ability],
    dc: Object.keys(dcFields).length ? dcFields : undefined,
  });
}

/**
 * A check with every field written: a blank ability lets the associated skill or tool supply it, and
 * a blank DC (no `dc`, no `calculation`) shows no DC.
 */
export function activityCheck({
  ability = "", associated = [], calculation = "", dc, bonus, visible,
}: IActivityCheckShape = {}): I5eActivityCheck {
  return {
    ability,
    associated: Array.isArray(associated) ? [...associated] : [associated],
    dc: { calculation, formula: dc === undefined ? "" : `${dc}` },
    ...definedFields({ bonus, visible }),
  };
}

/** Only the check fields given, nothing defaulted, for a block merged over the parsed check. */
export function checkPatch({
  ability, associated, calculation, dc, bonus, visible,
}: IActivityCheckShape): I5eActivityCheck {
  const dcFields = definedFields({ calculation, formula: dc === undefined ? undefined : `${dc}` });
  return definedFields({
    ability,
    associated: associated === undefined ? undefined : Array.isArray(associated) ? [...associated] : [associated],
    dc: Object.keys(dcFields).length ? dcFields : undefined,
    bonus,
    visible,
  });
}

/** A check against the caster's spell save DC. */
export function spellcastingCheck(ability = "", associated: string | string[] = []): I5eActivityCheck {
  return activityCheck({ ability, associated, calculation: "spellcasting" });
}

export function activityTarget({
  type, count = "", choice = false, special = "", template, prompt, override = true,
}: IActivityTargetShape): I5eActivityTarget {
  return {
    override,
    affects: { type, count, choice, special },
    template: { ...emptyTargetTemplate(), ...(template ?? {}) },
    ...(prompt === undefined ? {} : { prompt }),
  };
}

/**
 * Only the target fields given, nothing defaulted, for a block merged over the parsed target or a
 * `targetOverride` the parser takes whole. `type`, `count`, `choice` and `special` are the
 * `affects` fields; `template` holds only the template fields given.
 */
export function targetPatch({
  type, count, choice, special, template, prompt, override,
}: TActivityTargetPatch): I5eActivityTarget {
  const affects = definedFields({ type, count, choice, special });
  return definedFields({
    override,
    affects: Object.keys(affects).length ? affects : undefined,
    template: template ? { ...template } : undefined,
    prompt,
  });
}

/** The user alone. */
export function selfTarget(): I5eActivityTarget {
  return activityTarget({ type: "self" });
}

/** `count` creatures (one by default), with no area. */
export function creatureTarget(count = "1"): I5eActivityTarget {
  return activityTarget({ type: "creature", count });
}

/** The stored `{ allowed, max }` for the compact scaling option: false none, true unlimited, a formula a maximum. */
function consumptionScaling(scaling: boolean | string): NonNullable<I5eActivityConsumption["scaling"]> {
  return typeof scaling === "string" ? { allowed: true, max: scaling } : { allowed: scaling, max: "" };
}

/** A consumption block with every field written: no scaling and a spell slot toggle on by default. */
export function activityConsumption({
  targets = [], scaling = false, spellSlot = true,
}: IActivityConsumptionShape = {}): I5eActivityConsumption {
  return { scaling: consumptionScaling(scaling), spellSlot, targets: [...targets] };
}

/** Only the consumption fields given, for a block merged over the parsed consumption. */
export function consumptionPatch({ targets, scaling, spellSlot }: IActivityConsumptionShape): I5eActivityConsumption {
  return definedFields({
    scaling: scaling === undefined ? undefined : consumptionScaling(scaling),
    spellSlot,
    targets: targets === undefined ? undefined : [...targets],
  });
}

/** One consumption target with every field written. */
export function consumeTarget({
  type, target = "", value = "1", scalingMode = "", scalingFormula = "",
}: IConsumeTargetShape): I5eConsumptionTarget {
  return { type, target, value, scaling: { mode: scalingMode, formula: scalingFormula } };
}

/** Uses of this item (`target` blank) or of another item (its id, name or `feat:<identifier>`). */
export function itemUsesTarget(value: string | number = "1", target = "", scaling: IConsumeTargetScalingShape = {}): I5eConsumptionTarget {
  return consumeTarget({ type: "itemUses", target, value, ...scaling });
}

/** Uses of this activity. */
export function activityUsesTarget(value: string | number = "1", scaling: IConsumeTargetScalingShape = {}): I5eConsumptionTarget {
  return consumeTarget({ type: "activityUses", value, ...scaling });
}

/** Spell slots of `level` ("1" to "9"). */
export function spellSlotTarget(level: string, value: string | number = "1", scaling: IConsumeTargetScalingShape = {}): I5eConsumptionTarget {
  return consumeTarget({ type: "spellSlots", target: level, value, ...scaling });
}

/** Hit dice: "smallest", "largest" or a die size ("d8"). */
export function hitDiceTarget(die: string, value: string | number = "1", scaling: IConsumeTargetScalingShape = {}): I5eConsumptionTarget {
  return consumeTarget({ type: "hitDice", target: die, value, ...scaling });
}

/** An actor attribute by its path under `system` ("spells.pact.value", "attributes.exhaustion"). */
export function attributeTarget(path: string, value: string | number = "1", scaling: IConsumeTargetScalingShape = {}): I5eConsumptionTarget {
  return consumeTarget({ type: "attribute", target: path, value, ...scaling });
}

/** Quantity of an inventory item, by its identifier. */
export function materialTarget(identifier: string, value: string | number = "1", scaling: IConsumeTargetScalingShape = {}): I5eConsumptionTarget {
  return consumeTarget({ type: "material", target: identifier, value, ...scaling });
}

/**
 * An attack with every field written: a blank ability (dnd5e picks one), no bonus, not flat, and
 * dnd5e's own critical threshold unless one is given.
 */
export function activityAttack({
  ability = "", bonus = "", flat = false, type = "", classification = "", criticalThreshold,
}: IActivityAttackShape = {}): I5eActivityAttack {
  return { ability, bonus, critical: { threshold: criticalThreshold }, flat, type: { value: type, classification } };
}

/** Only the attack fields given, for a block merged over the parsed attack. */
export function attackPatch({
  ability, bonus, flat, type, classification, criticalThreshold,
}: IActivityAttackShape): I5eActivityAttack {
  const typeFields = definedFields({ value: type, classification });
  return definedFields({
    ability,
    bonus,
    critical: criticalThreshold === undefined ? undefined : { threshold: criticalThreshold },
    flat,
    type: Object.keys(typeFields).length ? typeFields : undefined,
  });
}

/** A melee weapon attack with every field written. */
export function meleeWeaponAttack(fields: TAttackShorthandShape = {}): I5eActivityAttack {
  return activityAttack({ ...fields, type: "melee", classification: "weapon" });
}

/** A ranged weapon attack with every field written. */
export function rangedWeaponAttack(fields: TAttackShorthandShape = {}): I5eActivityAttack {
  return activityAttack({ ...fields, type: "ranged", classification: "weapon" });
}

/** A melee spell attack with every field written. */
export function meleeSpellAttack(fields: TAttackShorthandShape = {}): I5eActivityAttack {
  return activityAttack({ ...fields, type: "melee", classification: "spell" });
}

/** A ranged spell attack with every field written. */
export function rangedSpellAttack(fields: TAttackShorthandShape = {}): I5eActivityAttack {
  return activityAttack({ ...fields, type: "ranged", classification: "spell" });
}

/** A melee unarmed attack with every field written. */
export function unarmedAttack(fields: TAttackShorthandShape = {}): I5eActivityAttack {
  return activityAttack({ ...fields, type: "melee", classification: "unarmed" });
}

/**
 * Only the damage fields given, for a block merged over the parsed damage (every damage block an
 * enricher writes is one: there is no damage override). `parts` is kept as given, not copied, as the
 * literal it replaces kept it.
 */
export function damagePatch({ parts, onSave, includeBase, critical, criticalBonus }: IActivityDamageShape): I5eActivityDamage {
  const criticalFields = definedFields({ allow: critical, bonus: criticalBonus });
  return definedFields({
    critical: Object.keys(criticalFields).length ? criticalFields : undefined,
    includeBase,
    onSave,
    parts,
  });
}

/** An enchant activity's `enchant` block, enchanting the item the user picks unless `self` is set. */
export function activityEnchant({ self = false }: IActivityEnchantShape = {}): I5eActivityEnchant {
  return { self };
}

/** An enchant activity that enchants its own item. */
export function selfEnchant(): I5eActivityEnchant {
  return activityEnchant({ self: true });
}

/**
 * An enchant activity's whole `restrictions` block, with dnd5e's defaults (any item type, no category
 * or property limit, magical items refused) for the fields left out. The parser never builds this
 * block, so it always lands over those defaults.
 */
export function enchantRestrictions({
  type = "", categories = [], properties = [], allowMagical = false,
}: IEnchantRestrictionsShape = {}): I5eActivityRestrictions {
  return { allowMagical, categories: [...categories], properties: [...properties], type };
}

/** Restrictions to weapons, optionally of some categories ("simpleM", "natural"). */
export function weaponRestrictions(fields: TEnchantRestrictionsShorthandShape = {}): I5eActivityRestrictions {
  return enchantRestrictions({ ...fields, type: "weapon" });
}

/** Restrictions to equipment items, optionally of some categories ("heavy", "shield"). */
export function equipmentRestrictions(fields: TEnchantRestrictionsShorthandShape = {}): I5eActivityRestrictions {
  return enchantRestrictions({ ...fields, type: "equipment" });
}

/**
 * A cast activity's whole `spell` block, for `build.spellOverride` (which replaces the block): dnd5e's
 * defaults for the fields left out (all three components, shown in the spellbook, the spell's own
 * level, no fixed attack bonus or save DC). The uuid and ability are written only when given.
 */
export function castSpell({
  uuid, ability, level = null, properties = ["vocal", "somatic", "material"], spellbook = true,
  challengeAttack, challengeSave, challengeOverride = false,
}: IActivitySpellShape = {}): I5eActivitySpell {
  return definedFields({
    ability,
    challenge: { attack: challengeAttack, save: challengeSave, override: challengeOverride },
    level,
    properties: [...properties],
    spellbook,
    uuid,
  });
}

/** Only the cast spell fields given, for a `spell` block merged over the parsed one in `overrides.data`. */
export function castSpellPatch({
  uuid, ability, level, properties, spellbook, challengeAttack, challengeSave, challengeOverride,
}: IActivitySpellShape): I5eActivitySpell {
  const challenge = definedFields({ attack: challengeAttack, save: challengeSave, override: challengeOverride });
  return definedFields({
    ability,
    challenge: Object.keys(challenge).length ? challenge as I5eActivitySpell["challenge"] : undefined,
    level,
    properties,
    spellbook,
    uuid,
  });
}

/**
 * Only the visibility fields given, for a block merged over the parsed visibility in
 * `overrides.data` (a patch only: the parser and the `requireMagic` hint set `requireMagic` before
 * the merge, and a whole block would overwrite it). `minLevel` / `maxLevel` nest as `level`.
 */
export function visibilityPatch({
  identifier, minLevel, maxLevel, requireAttunement, requireIdentification,
}: IActivityVisibilityShape): I5eActivityVisibility {
  const level = definedFields({ min: minLevel, max: maxLevel });
  return definedFields({
    identifier,
    level: Object.keys(level).length ? level : undefined,
    requireAttunement,
    requireIdentification,
  });
}

/** Shown from level `min` (null for no lower limit) to `max` (no limit by default) of the `identifier` class. */
export function classLevelVisibility(identifier: string, min: number | null, max: number | null = null): I5eActivityVisibility {
  return visibilityPatch({ identifier, minLevel: min, maxLevel: max });
}

/** A summon activity's `summon` block (the parser never builds one, so it lands over dnd5e's defaults). */
export function activitySummon({ mode = "", prompt = true }: IActivitySummonShape = {}): I5eActivitiesSummon {
  return { mode, prompt };
}

/**
 * A summon activity's whole `match` block: which of the summoner's values the creature uses (its
 * proficiency, attack bonus, save DC, disposition, and `ability` for its attacks), off by default.
 */
export function summonMatch({
  ability = "", attacks = false, disposition = false, proficiency = false, saves = false,
}: I5eSummonsMatch = {}): I5eSummonsMatch {
  return { ability, attacks, disposition, proficiency, saves };
}

/**
 * Only the match fields given, for a block merged over one already built: the parser's summon
 * defaults, the companion data and the Find Familiar data are all merged over the activity, so a
 * whole block there would reset a field the enricher set (Vermin Companions' disposition).
 */
export function summonMatchPatch(fields: I5eSummonsMatch): I5eSummonsMatch {
  return definedFields({ ...fields });
}

/** A summon activity's whole `bonuses` block: formulas added to the creature, blank by default. */
export function summonBonuses({
  ac = "", hd = "", hp = "", attackDamage = "", saveDamage = "", healing = "",
}: I5eSummonsBonuses = {}): I5eSummonsBonuses {
  return { ac, attackDamage, hd, healing, hp, saveDamage };
}

/**
 * Only the summon bonuses given, for a block merged over one already built: an activity with
 * `duplicate: true` copies the finished activity, whose bonuses can include ones the companion
 * parser added (such as its Hit Dice count), so a whole block there would reset them.
 */
export function summonBonusesPatch(fields: I5eSummonsBonuses): I5eSummonsBonuses {
  return definedFields({ ...fields });
}

/**
 * One summon profile, with only the fields given (dnd5e generates its `_id` and fills the rest);
 * `minLevel` / `maxLevel` nest as `level`. `types` is kept as given.
 */
export function summonProfile({
  count, cr, minLevel, maxLevel, name, types, uuid,
}: ISummonProfileShape): I5eSummonProfile {
  const level = definedFields({ min: minLevel, max: maxLevel });
  return definedFields({
    count,
    cr,
    level: Object.keys(level).length ? level : undefined,
    name,
    types,
    uuid,
  });
}

/**
 * A transform activity's whole `transform` block, dnd5e's defaults filled: by challenge rating, no
 * customised settings, no preset. `formless` only matters in "form" mode.
 */
export function activityTransform({
  customize = false, formless = false, mode = "cr", preset = "",
}: TActivityTransformShape = {}): I5eActivityTransform {
  return { customize, formless, mode, preset };
}

/**
 * Only the transformation settings given: dnd5e fills each field left out with its own default (the
 * `default` entries of `CONFIG.DND5E.transformation`, not the preset's), and an activity with
 * `duplicate: true` keeps the copied settings it does not name.
 */
export function transformSettings(fields: I5eActivitySettings): I5eActivitySettings {
  return definedFields({ ...fields });
}

/**
 * One transform profile, with only the fields given (dnd5e generates its `_id` and fills the rest);
 * `minLevel` / `maxLevel` nest as `level`.
 */
export function transformProfile({
  cr, minLevel, maxLevel, movement, name, sizes, types, uuid,
}: ITransformProfileShape): I5eSummonProfile {
  const level = definedFields({ min: minLevel, max: maxLevel });
  return definedFields({
    cr,
    level: Object.keys(level).length ? level : undefined,
    movement,
    name,
    sizes,
    types,
    uuid,
  });
}

/**
 * Only the description fields given: the parser writes the activity's `chatFlavor`, so a block in
 * `data` merges over it. `value` is the dnd5e 6 chat description HTML.
 */
export function descriptionPatch({ chatFlavor, value }: TActivityDescriptionShape): TActivityDescriptionShape {
  return definedFields({ chatFlavor, value });
}

/**
 * Only the teleport fields given. A custom distance needs `override: true` with `value` (blank for
 * any distance); `units` left out keeps dnd5e's default length unit, which follows the world's
 * metric setting, so give it only when the text fixes one.
 */
export function teleportPatch({ override, units, value }: I5eActivityTeleport): I5eActivityTeleport {
  return definedFields({ override, units, value });
}

/**
 * Only the Active Effect duration fields given, for an effect hint's `data`, which is merged over the
 * effect last. Prefer the hint's `options.durationSeconds` and `options.expiry`: they set the whole
 * duration (seconds) and stop the description parser stamping its own. This is for what those cannot
 * say: clearing `value` while keeping the built expiry, a duration on a `noCreate` effect
 * (`durationSeconds` does not reach a reused effect, though `expiry` does), or a unit other than
 * seconds. Foundry's `units` is not nullable (a null is cleaned back to "seconds"), so it takes no null.
 */
export function effectDurationPatch(
  fields: Omit<IEffectDuration, "units"> & { units?: TEffectDurationUnit },
): IEffectDuration {
  return definedFields({ ...fields });
}
