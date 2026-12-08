import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import utils from "../../../lib/Utils";
import logger from "../../../lib/Logger";

/**
 * Attack bonus giving an item's attack the wielder's Proficiency Bonus exactly once. dnd5e adds the
 * item's own proficiency term to every attack and writes that term into the attack's roll data as
 * `prof`, so "@prof" in an attack bonus reads the item's term rather than the actor's bonus: 0 on a
 * consumable or wondrous item a character carries (adding nothing), and a second copy on an item
 * counted proficient (an NPC's equipment, a consumable with Tavern Brawler). The actor's bonus less
 * the item's own term totals one Proficiency Bonus in every case. Flat attacks keep the actor's
 * `@prof`, since dnd5e adds no item term to them.
 */
export const ACTOR_PROF_ATTACK_BONUS = "@attributes.prof - @item.prof.flat";

/** An item's unmodified source text, including property rules kept outside its description. */
export function itemText(enricher: DDBEnricherData): string {
  const source = (enricher.ddbParser as DDBItem).ddbDefinition;
  return [source.description, ...(source.properties ?? []).map((p) => p.description)]
    .join(" ")
    .replace(/<[^>]*>/g, " ")
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasItemSource(enricher: DDBEnricherData, ...ids: number[]): boolean {
  return ((enricher.ddbParser as DDBItem).ddbDefinition.sources ?? []).some(
    (source) => source.sourceType === 1 && ids.includes(source.sourceId),
  );
}

/**
 * The spells DDB attached to this item (character imports and munches both pass the item spells
 * in). The item-spell path builds their cast activities, so an enricher adding its own cast skips
 * these.
 */
export function shippedItemSpellNames(enricher: DDBEnricherData): string[] {
  const definitionId = enricher.ddbParser?.ddbDefinition?.id;
  // only the item parser carries the character's item spells; the parser union has no `raw`
  const parser = enricher.ddbParser as { raw?: { itemSpells?: I5eSpellItem[] } } | undefined;
  const itemSpells = parser?.raw?.itemSpells ?? [];
  return itemSpells
    .filter((spell) => spell.flags?.ddbimporter?.dndbeyond?.lookup === "item"
      && spell.flags?.ddbimporter?.dndbeyond?.lookupId === definitionId
      // a spell read from the description gives way to the enricher's own cast of it
      && !foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell"))
    .map((spell) => spell.flags?.ddbimporter?.originalName ?? spell.name);
}

/**
 * A cantrip an item casts at a printed tier, as an attack: "ray of frost (no charges, or 1 charge to
 * cast at 5th level)". A cast cantrip scales with whoever holds the item, so a tier the item fixes is
 * an attack with that tier's dice. `bonus` is the item's printed attack bonus; without one the attack
 * uses the wielder's spellcasting ability. `charges` is the item charge cost; 0 attacks for free.
 */
export function itemCantripAttack(
  name: string,
  { dice, denomination, damageType, charges = 0, range, bonus }: {
    dice: number; denomination: number; damageType: string; charges?: number; range: string; bonus?: number;
  },
): IDDBAdditionalActivity {
  const parts = [DDBEnricherData.basicDamagePart({ number: dice, denomination, type: damageType })];
  const attack: I5eActivityAttack = bonus === undefined
    ? { ability: "spellcasting", bonus: "", flat: false, type: { value: "ranged", classification: "spell" } }
    : { ability: "none", bonus: `${bonus}`, flat: true, type: { value: "ranged", classification: "spell" } };
  return {
    init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
    build: {
      generateAttack: true,
      generateDamage: true,
      generateActivation: true,
      generateConsumption: false,
      generateRange: true,
      generateTarget: true,
      includeBaseDamage: false,
      damageParts: parts,
      activationOverride: { type: "action", value: 1, condition: "" },
      rangeOverride: { override: true, value: range, units: "ft", special: "" },
      targetOverride: { override: true, affects: { count: "1", type: "creature" }, template: {} },
    },
    overrides: {
      noConsumeTargets: charges === 0,
      addItemConsume: charges > 0,
      ...(charges > 0 ? { itemConsumeValue: `${charges}` } : {}),
      allowCritical: true,
      data: {
        attack,
        damage: { includeBase: false, parts },
        duration: { value: "", units: "inst", special: "", override: true },
        // the item works only for someone attuned to it; dnd5e leaves attack activities visible
        // unless requireMagic is set, from which it derives the attunement gate
        visibility: { requireMagic: true },
      },
    },
  };
}

/**
 * The 2014 Chill Touch rider for an item's fixed-tier Chill Touch attacks: the target can't regain
 * Hit Points until the start of the attacker's next turn (an undead one also has Disadvantage on
 * attacks against the attacker until the end of that turn, left to the description).
 */
export function chillTouchAttackEffect(activitiesMatch: string[]): IDDBEffectHint {
  return {
    name: "Chill Touch",
    activitiesMatch,
    options: {
      transfer: false,
      expiry: "sourceStart",
      description: "Can't regain Hit Points until the start of the attacker's next turn. An Undead target also has Disadvantage on attack rolls against the attacker until the end of the attacker's next turn.",
    },
    changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("healing", 30)],
  };
}

/** Removes the cast activities of the listed spells, for a cantrip an enricher builds as attacks. */
export function removeItemCasts(data: { system?: { activities?: Record<string, I5eActivity> } }, spells: string[]): void {
  const activities = data.system?.activities ?? {};
  for (const [id, activity] of Object.entries(activities)) {
    if (activity.type === "cast" && spells.includes(itemCastSpellName(activity))) delete activities[id];
  }
}

/**
 * This item's DDB spells on the character's item spell list, matched by name; all of them without
 * `spells`.
 */
function itemSpellListEntries(enricher: DDBEnricherData, spells?: string[]): I5eSpellItem[] {
  const definitionId = enricher.ddbParser?.ddbDefinition?.id;
  // only the item parser carries the character's item spells; the parser union has no `raw`
  const parser = enricher.ddbParser as { raw?: { itemSpells?: I5eSpellItem[] } } | undefined;
  return (parser?.raw?.itemSpells ?? []).filter((spell) => spell.flags?.ddbimporter?.dndbeyond?.lookup === "item"
    && spell.flags?.ddbimporter?.dndbeyond?.lookupId === definitionId
    && (!spells || spells.includes(String(spell.flags?.ddbimporter?.originalName ?? spell.name).replace(/[\u2018\u2019]/g, "'"))));
}

/**
 * Takes this item's DDB spells off the character's spell list, for a spell the item does not cast
 * (DDB's wrong spell): one the compendium lacks would otherwise stay there as its own document.
 */
export function removeItemSpellListEntries(enricher: DDBEnricherData, spells: string[]): void {
  for (const spell of itemSpellListEntries(enricher, spells)) {
    foundry.utils.setProperty(spell, "flags.ddbimporter.removeSpell", true);
  }
}

/**
 * Makes this item's DDB spells on the character's spell list at will. A spell the compendium lacks
 * gets a "Cast <Spell>" utility on the item in place of its cast and also stays on the spell list as
 * its own document, carrying DDB's limited use; run from `cleanup` beside `setItemCastUses` so that
 * copy matches the cast. Linked spells are
 * cleared too, harmlessly: they leave the list once the inventory is parsed.
 */
export function setItemSpellListAtWill(enricher: DDBEnricherData, spells: string[]): void {
  for (const spell of itemSpellListEntries(enricher, spells)) {
    spell.system.uses = { spent: null, max: "", recovery: [] };
    for (const activity of Object.values((spell.system.activities ?? {}) as Record<string, I5eActivity>)) {
      const targets = activity.consumption?.targets ?? [];
      const kept = targets.filter((target) => !["itemUses", "activityUses"].includes(target.type));
      if (kept.length !== targets.length) foundry.utils.setProperty(activity, "consumption.targets", kept);
    }
  }
}

/**
 * Remove the cast activities the parser built from DDB's item spells, for an item whose official
 * copy has none (its own activity already applies the spell's benefit), and take those spells off
 * the character's spell list, where one the compendium lacks would otherwise stay.
 */
export function removeItemSpellCasts(enricher: DDBEnricherData): void {
  const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
  for (const [id, activity] of Object.entries(activities)) {
    if (activity.type === "cast") delete activities[id];
  }
  for (const spell of itemSpellListEntries(enricher)) {
    foundry.utils.setProperty(spell, "flags.ddbimporter.removeSpell", true);
  }
}

/**
 * How far an on-hit property reaches: the weapon's long range, or its reach for a melee weapon
 * (10 feet for a glaive or whip), so the rider can target what the weapon hit.
 */
export function weaponRange(enricher: DDBEnricherData): { value: string; units: TDistanceUnit } {
  const parser = enricher.ddbParser as DDBItem | undefined;
  const definition = parser?.ddbDefinition;
  if (definition) {
    // the enricher runs before the parser sets the weapon's final range, so this mirrors it: DDB
    // lists reach weapons at 5 feet, and a thrown weapon's long range is its reach for a rider
    const short = definition.range || 5;
    const reach = definition.properties?.some((property) => property.name === "Reach") && short === 5 ? 5 : 0;
    const long = definition.longRange && definition.longRange !== definition.range ? definition.longRange : 0;
    return { value: String((long || short) + reach), units: "ft" };
  }
  const range = (parser?.data?.system as { range?: { value?: number | null; long?: number | null } } | undefined)?.range;
  return { value: String(range?.long || range?.value || 5), units: "ft" };
}

/** Secondary modes start without the weapon's damage, charge cost, area or applied effects. */
export function itemActivity(
  name: string,
  type: IDDBActivityType,
  overrides: IDDBActivityData = {},
  build: IDDBActivityBuild = {},
): IDDBAdditionalActivity {
  const defaults: Partial<I5eActivity> = { damage: { includeBase: false, parts: [] } };
  const data = ["attack", "save", "damage"].includes(type)
    ? foundry.utils.mergeObject(defaults, overrides.data ?? {}, { inplace: false })
    : overrides.data;
  return {
    init: { name, type, id: itemActivityId(name) },
    build: {
      generateActivation: true,
      generateTarget: true,
      generateRange: true,
      generateDamage: false,
      generateConsumption: false,
      includeBaseDamage: false,
      activationOverride: { type: "special", value: null, condition: "" },
      rangeOverride: { units: "self" },
      targetOverride: { affects: { type: "self", count: "", choice: false }, template: { type: "" } },
      ...build,
    },
    overrides: {
      noConsumeTargets: true,
      noSpellslot: true,
      noeffect: true,
      noTemplate: true,
      allowCritical: type === "attack",
      ...overrides,
      data,
    },
  };
}

/**
 * A weapon whose Thrown property carries its own die in DDB's notes ("Does 1d8 damage when thrown",
 * the Snaerispear): dnd5e has one base damage for every attack mode, and its rules cannot step a
 * die, so throwing gets an attack of its own (Thrown) rolling that die with the weapon's damage
 * types (plus `extraTypes`). `fallbackNote` stands in for a record that lacks the note. Empty when
 * the weapon has no such note.
 */
export function thrownDamageAttack(enricher: DDBEnricherData, extraTypes: string[] = [], fallbackNote = ""): IDDBAdditionalActivity[] {
  const definition = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition;
  const note = definition?.properties?.find((property) => property.name === "Thrown")?.notes || fallbackNote;
  const dice = (/(\d+)d(\d+) damage when thrown/i).exec(note);
  if (!definition || !dice) return [];
  const own = definition.damageType?.toLowerCase();
  const types = [own, ...extraTypes].filter((type): type is string => Boolean(type && CONFIG.DND5E.damageTypes[type]));
  return [itemActivity("Thrown", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
    allowCritical: true,
    data: {
      attack: { type: { value: "ranged", classification: "weapon" } },
      damage: {
        includeBase: false,
        parts: [DDBEnricherData.basicDamagePart({ number: Number(dice[1]), denomination: Number(dice[2]), types: [...new Set(types)], bonus: "@mod" })],
      },
      duration: { value: "", units: "inst", special: "", override: true },
    } as Partial<I5eActivity>,
  }, {
    generateAttack: true,
    generateDamage: true,
    activationOverride: { type: "action", value: 1, condition: `Throw the weapon: ${dice[1]}d${dice[2]} damage in place of its usual die` },
    // an attack with no range of its own takes the weapon's thrown ranges
    generateRange: false,
    targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
  })];
}

/**
 * dnd5e takes a roll's attack mode from the item's last-used flag for that activity, else the
 * weapon's first mode (One-Handed), so the Thrown attack starts in the thrown mode: thrown rules,
 * quantity spending and the card label follow it. Run from `cleanup` alongside `thrownDamageAttack`.
 */
export function setThrownAttackMode(enricher: DDBEnricherData, fallbackNote = ""): void {
  if (thrownDamageAttack(enricher, [], fallbackNote).length === 0) return;
  foundry.utils.setProperty(enricher.data, `flags.dnd5e.last.${itemActivityId("Thrown")}.attackMode`, "thrown");
}

interface IItemFeatureOptions {
  /** a utility by default; a teleport for a feature that moves the user ("teleport to the point") */
  type?: IDDBActivityType;
  activationType?: TActivationCost;
  /** how many of the activation type ("1 minute"), 1 by default */
  activationValue?: number;
  condition?: string;
  /** usable once per this period from the activity's own use ("can't be used again until the next dawn") */
  period?: TLimitedUsePeriod;
  /** how many uses the `period` gives back, 1 by default ("three times and regains all uses daily at dusk") */
  periodUses?: string;
  /** item uses spent per use */
  charges?: string;
  /** a range in feet or miles; the user's own space when absent */
  range?: { value: string; units: TDistanceUnit };
  /** one creature (or `targetCount`) rather than the user */
  targetCreature?: boolean;
  /** the special range text of a `targetCreature` feature with no `range` ("the creature hit") */
  rangeSpecial?: string;
  targetCount?: string;
  duration?: { value: string; units: string; special?: string; concentration?: boolean };
  roll?: { formula: string; name: string };
  /** offers the item's effects matched to it on its card */
  effects?: boolean;
}

/**
 * One of an item's named features ("Fate Swap", "Borrow Object") as a utility: its activation, an
 * optional once-per-period use of its own or item charge cost, range, target, duration and roll.
 * For items whose features each have their own daily use, which the single parsed utility (spending
 * the item's one use) cannot express.
 */
export function itemFeature(name: string, options: IItemFeatureOptions = {}): IDDBAdditionalActivity {
  const activationType = options.activationType ?? "special";
  const data: Partial<I5eActivity> = {};
  if (options.period) {
    data.uses = { spent: 0, max: options.periodUses ?? "1", recovery: [{ period: options.period, type: "recoverAll", formula: "" }] };
  }
  // without one the activity would take the item's parsed duration
  foundry.utils.setProperty(data, "duration", { special: "", ...(options.duration ?? { value: "", units: "inst" }), override: true });
  if (options.roll) {
    foundry.utils.setProperty(data, "roll", { prompt: false, visible: true, ...options.roll });
  }
  return itemActivity(name, options.type ?? DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
    noConsumeTargets: !options.charges && !options.period,
    addItemConsume: Boolean(options.charges),
    ...(options.charges ? { itemConsumeValue: options.charges } : {}),
    addActivityConsume: Boolean(options.period),
    noeffect: !options.effects,
    data,
  }, {
    activationOverride: {
      type: activationType,
      value: activationType === "special" ? null : (options.activationValue ?? 1),
      condition: options.condition ?? "",
    },
    // a creature "you can see" with no stated distance is a special range, not the user's own space
    rangeOverride: options.range
      ? { override: true, value: options.range.value, units: options.range.units, special: "" }
      : options.targetCreature ? { override: true, value: null, units: "spec", special: options.rangeSpecial ?? "" } : { units: "self" },
    targetOverride: options.targetCreature
      ? { override: true, affects: { count: options.targetCount ?? "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"]
      : { affects: { type: "self", count: "", choice: false }, template: { type: "" } } as IDDBActivityBuild["targetOverride"],
  });
}

/**
 * The stage of a staged artifact (a Vestige of Divergence or an Arm of the Betrayers) from its
 * record name: 0 dormant, 1 awakened, 2 exalted. DDB's unsuffixed record carries the exalted text,
 * so it reads as exalted.
 */
export function artifactStage(recordName: string): number {
  const match = (/\((Dormant|Awakened|Exalted)\)\s*$/i).exec(recordName);
  return match ? ["dormant", "awakened", "exalted"].indexOf(match[1].toLowerCase()) : 2;
}

/**
 * DDB's unsuffixed staged artifact record carries the exalted text but none of the exalted
 * record's magical bonus (a weapon's attack bonus, or armor's or a shield's AC bonus): give it the
 * exalted bonus when DDB left it empty. Run from an `override.func`.
 */
export function fillUnstagedMagicalBonus(enricher: DDBEnricherData, bonus: number): void {
  const name = enricher.ddbName;
  if ((/\((Dormant|Awakened|Exalted)\)\s*$/i).test(name)) return;
  const system = enricher.data.system as { magicalBonus?: number | string | null; armor?: { magicalBonus?: number | string | null } };
  if (enricher.data.type === "weapon") {
    if (!system.magicalBonus) system.magicalBonus = bonus;
  } else if (system.armor && !system.armor.magicalBonus) {
    system.armor.magicalBonus = bonus;
  }
}

/**
 * Removes changes with the given keys from the effect DDB's modifiers produced (named for the item),
 * for an enricher that rebuilds one of them conditionally (an unconditional skill Advantage DDB
 * grants where the text limits it). Run from an `override.func`, which sees the enricher's own
 * effects too: those, such as an opt-in's disabled fallback with the same key, are left alone.
 */
export function dropAutoChanges(data: { name?: string; effects?: I5eEffectData[] }, keys: string[]): void {
  for (const effect of data.effects ?? []) {
    if (effect.name !== data.name) continue;
    const changes = foundry.utils.getProperty(effect, "system.changes") as IActiveEffectChangeData[] | undefined;
    if (!changes?.some((change) => keys.includes(change.key))) continue;
    foundry.utils.setProperty(effect, "system.changes", changes.filter((change) => !keys.includes(change.key)));
  }
}

/**
 * A weapon that turns into a mundane object that can't attack (a bracelet, a spoon) and back: a
 * self-targeted Transform enchant whose enchantment renames the item "(Form)", makes it an improvised
 * weapon, hides its attacks and renames the activity to the way back; using it again removes the
 * enchantment, as dnd5e toggles a self-enchantment.
 */
export function objectFormTransform({ form, condition, activationType = "action" }: {
  form: string;
  condition: string;
  activationType?: TActivationCost;
}): { activity: IDDBAdditionalActivity; effect: IDDBEffectHint } {
  const name = "Transform";
  const helper = DDBEnricherData.ChangeHelper;
  return {
    activity: itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
      noeffect: false,
      activationType,
      activationCondition: condition,
      data: {
        enchant: { self: true },
        restrictions: { type: "weapon", allowMagical: true },
        // an applied effect with no expiry inherits the activity's duration; the form is open-ended
        duration: { value: "", units: "spec", special: "Until you change it back to its weapon form" },
      },
    }),
    effect: {
      name: `${form} Form`,
      type: "enchant",
      activityMatch: name,
      changes: [
        helper.overrideChange(`{} (${form})`, 20, "name"),
        helper.overrideChange("improv", 20, "system.type.value"),
        helper.overrideChange("Revert to Weapon", 20, "activities[enchant].name"),
        // a level range of 1 to 0 hides the attacks at every level: an owner without a character
        // level (an NPC) reads as level 0, which a cap of 0 alone still allows
        helper.overrideChange("1", 20, "activities[attack].visibility.level.min"),
        helper.overrideChange("0", 20, "activities[attack].visibility.level.max"),
      ],
      options: {
        showIcon: 2,
        // otherwise the effect takes a duration parsed from the item's text ("until the end of its next turn")
        durationSeconds: null,
        expiry: null,
        description: `The weapon is in its ${form.toLowerCase()} form and can't be used to make attacks. Use the activity again to change it back.`,
      },
      // a fixed id keeps an enchantment applied before a re-import linked to the re-imported profile
      data: { _id: utils.namedIDStub(`${form} Form`, { prefix: "ench", postfix: "ef" }) },
    },
  };
}

/**
 * How many pieces DDB counts in one of the item's bundles (1,000 ball bearings, 20 caltrops): DDB's
 * quantity counts the pieces, so gear used a bag at a time spends this many. 1 when it is no bundle.
 */
export function bundleSize(enricher: DDBEnricherData): number {
  const size = Number(foundry.utils.getProperty(enricher.ddbParser?.ddbDefinition ?? {}, "bundleSize"));
  return Number.isInteger(size) && size > 1 ? size : 1;
}

/**
 * What using bundled gear a bag at a time spends from its own quantity: a bag, or the rest of a stack
 * holding less (500 bearings still spill). An empty stack still costs one, so dnd5e refuses it.
 */
export function bagCost(enricher: DDBEnricherData): string {
  const size = bundleSize(enricher);
  return size > 1 ? `max(1, min(${size}, @item.quantity))` : "1";
}

/** The id `itemActivity` and `itemProperty` give the activity they build. */
export function itemActivityId(name: string): string {
  return utils.namedIDStub(name, { prefix: "ddbItem" });
}

/** The id `itemCast` gives a spell's cast activity. */
export function itemCastId(spell: string): string {
  return utils.namedIDStub(spell, { prefix: "cast" });
}

/**
 * A spell the item casts, linked to the spells compendium by name, as the item-spell path builds
 * one for spells DDB attaches: no components, no spell slot, and the item's printed save DC and
 * attack bonus when it has them. `charges` is the item charge cost; 0 casts for free. `perPeriod`
 * casts it once per that period from the activity's own use instead ("can't be used again until
 * the next dawn"). `level` casts it at that spell level ("the 5th-level version").
 */
export function itemCast(
  spell: string,
  { charges = 0, dc, attack, perPeriod, level }: {
    charges?: number; dc?: number; attack?: number; perPeriod?: TLimitedUsePeriod; level?: number;
  } = {},
): IDDBAdditionalActivity {
  const challenge = dc !== undefined || attack !== undefined
    ? { save: dc !== undefined ? `${dc}` : undefined, attack: attack !== undefined ? `${attack}` : undefined, override: true }
    : { save: undefined, attack: undefined, override: false };
  return {
    init: { name: spell, type: DDBEnricherData.ACTIVITY_TYPES.CAST, id: itemCastId(spell) },
    build: {
      generateSpell: true,
      spellOverride: {
        properties: ["vocal", "somatic", "material"],
        level: level ?? null,
        challenge,
        spellbook: true,
      },
      generateConsumption: false,
      generateActivation: false,
      generateTarget: false,
      generateDuration: false,
      generateRange: false,
    },
    overrides: {
      addSpellUuid: spell,
      // as the item-spell path does: the item's ruleset first, else the only printing there is
      addSpellUuidAnyRules: true,
      noSpellslot: true,
      noConsumeTargets: charges === 0 && !perPeriod,
      addItemConsume: charges > 0,
      ...(charges > 0 ? { itemConsumeValue: `${charges}` } : {}),
      ...(perPeriod
        ? {
          addActivityConsume: true,
          data: { uses: { spent: 0, max: "1", recovery: [{ period: perPeriod, type: "recoverAll" }] } },
        }
        : {}),
    },
  };
}

/** Keep imported expenditure while making a source-defined resource available to all its modes. */
export function itemUses(
  enricher: DDBEnricherData,
  max: string,
  recovery: I5eSystemLimitedUses["recovery"] = [],
): IDDBOverrideData {
  const parser = enricher.ddbParser as DDBItem;
  const spent = foundry.utils.getProperty(parser.data, "system.uses.spent") as number | null | undefined;
  return {
    retainUseSpent: true,
    // the uses parse (or a per-spell item, which clears them) can leave no spent count; DDB has it on
    // a character's item as limitedUse.numberUsed and on a party inventory item as chargesUsed
    uses: { max, spent: spent ?? parser.ddbItem?.limitedUse?.numberUsed ?? parser.ddbItem?.chargesUsed ?? 0, recovery, autoDestroy: false },
  };
}

interface IItemPropertyOptions {
  save?: { ability: string[]; formula?: string; calculation?: string };
  damageParts?: I5eDamagePart[];
  onSave?: "half" | "none" | "full";
  activationType?: TActivationCost;
  condition?: string;
  /** a template, or "creature" for one creature */
  template?: I5eActivityTarget["template"] | "creature";
  /** creatures targeted without a template, "1" by default */
  targetCount?: string;
  /** the wielder is the one affected (a save the property forces on its own bearer) */
  selfTarget?: boolean;
  /**
   * spend more charges than `charges` by consumption scaling: the highest scaling value dnd5e offers,
   * which counts the base use, so the most charges one use can spend
   */
  scalingMax?: string;
  range?: { value: string | null; units: TDistanceUnit; special?: string };
  /** item charges spent per use */
  charges?: string;
  /** the activity's own limited uses: max per recovery period */
  uses?: { max: string; period: string };
  noeffect?: boolean;
  data?: Partial<I5eActivity>;
}

/**
 * A weapon's activated or triggered property as its own save or damage activity: a trigger
 * condition, one creature or an area, an optional charge cost or once-per-period use, and no base
 * weapon damage.
 */
export function itemProperty(
  name: string,
  type: IDDBActivityType,
  options: IItemPropertyOptions,
): IDDBAdditionalActivity {
  const target = options.selfTarget
    ? { override: true, affects: { count: "", type: "self" }, template: {} }
    : options.template === "creature" || !options.template
      ? { override: true, affects: { count: options.targetCount ?? "1", type: "creature" }, template: {} }
      : { override: true, affects: { count: "", type: "creature" }, template: { units: "ft", ...options.template } };
  const data: Partial<I5eActivity> = foundry.utils.mergeObject({
    damage: { onSave: options.onSave ?? "none", includeBase: false, parts: options.damageParts ?? [] },
  }, options.data ?? {}, { inplace: false });
  if (options.uses) {
    foundry.utils.setProperty(data, "uses", {
      spent: 0,
      max: options.uses.max,
      recovery: [{ period: options.uses.period, type: "recoverAll" }],
    });
  }
  return {
    init: { name, type, id: itemActivityId(name) },
    build: {
      generateActivation: true,
      generateTarget: true,
      generateRange: true,
      generateConsumption: false,
      generateSave: Boolean(options.save),
      generateDamage: (options.damageParts?.length ?? 0) > 0,
      includeBaseDamage: false,
      damageParts: options.damageParts ?? [],
      saveOverride: options.save
        ? { ability: options.save.ability, dc: { calculation: options.save.calculation ?? "", formula: options.save.formula ?? "" } }
        : undefined,
      activationOverride: {
        type: options.activationType ?? "special",
        value: (options.activationType ?? "special") === "special" ? null : 1,
        condition: options.condition ?? "",
      },
      targetOverride: target as IDDBActivityBuild["targetOverride"],
      rangeOverride: options.selfTarget
        ? { override: true, value: null, units: "self", special: "" }
        : { override: true, value: options.range ? options.range.value : "5", units: options.range?.units ?? "ft", special: options.range?.special ?? "" },
    },
    overrides: {
      noConsumeTargets: !options.charges && !options.uses,
      addItemConsume: Boolean(options.charges),
      itemConsumeValue: options.charges,
      addActivityConsume: Boolean(options.uses),
      ...(options.scalingMax
        ? { addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: options.scalingMax }
        : {}),
      noeffect: options.noeffect ?? false,
      data,
    },
  };
}

/** An ability check a property calls for: "a DC 15 Strength (Athletics) check to free it". */
export function itemCheck(
  name: string,
  { ability, skill, dc, activationType = "action", activationValue = 1, condition = "", charges, period, self = false }: {
    ability: string; skill?: string; dc: string; activationType?: TActivationCost; condition?: string;
    /** how many of the activation type ("30 minutes of work"), 1 by default */
    activationValue?: number;
    /** the user makes the check ("you must succeed on a DC 15 Wisdom check") */
    self?: boolean;
    /** item uses spent per check */
    charges?: string;
    /** once per this period from the activity's own use */
    period?: TLimitedUsePeriod;
  },
): IDDBAdditionalActivity {
  // a check is instantaneous; without this it would take the item's parsed duration
  const data: Partial<I5eActivity> = { duration: { value: "", units: "inst", special: "", override: true } };
  if (self) data.range = { value: null, units: "self", special: "", override: true };
  if (period) data.uses = { spent: 0, max: "1", recovery: [{ period, type: "recoverAll", formula: "" }] };
  return {
    init: { name, type: DDBEnricherData.ACTIVITY_TYPES.CHECK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
    build: {
      generateCheck: true,
      generateActivation: true,
      generateConsumption: false,
      generateTarget: true,
      checkOverride: { ability, associated: skill ? [skill] : [], dc: { calculation: "", formula: dc } },
      activationOverride: { type: activationType, value: activationType === "special" ? null : activationValue, condition },
      targetOverride: self
        ? { override: true, affects: { count: "", type: "self" }, template: {} }
        : { override: true, affects: { count: "1", type: "creature" }, template: {} },
    },
    overrides: {
      noConsumeTargets: !charges && !period,
      addItemConsume: Boolean(charges),
      ...(charges ? { itemConsumeValue: charges } : {}),
      addActivityConsume: Boolean(period),
      noTemplate: true,
      noeffect: true,
      data,
    },
  };
}

/**
 * The check an item asks for before you can attune to it ("Requires attunement by a DC 20
 * Intelligence (Arcana) check"): the bearer's own check, usable while the item is still unattuned,
 * where an attunement item's activities otherwise default to requireMagic.
 */
export function attunementCheck(ability: string, skill: string, dc: string, condition: string): IDDBAdditionalActivity {
  const check = itemCheck("Attunement Check", { ability, skill, dc, activationType: "special", self: true, condition });
  foundry.utils.setProperty(check, "overrides.data.visibility.requireMagic", false);
  return check;
}

/** The first "DC N" in a stretch of item text, or the fallback. */
export function textDC(text: string, pattern: RegExp, fallback: string): string {
  return pattern.exec(text)?.[1] ?? fallback;
}

/**
 * Retributive Strike (Staff of Power, Staff of the Magi): break the staff in a 30 foot sphere
 * around it for force damage scaled by its remaining charges, a Dexterity save for half. The 2014
 * printing scales by distance band (the nearest band's multiplier is used, the others are in the
 * condition), the 2024 one by a flat multiplier; the wielder takes the self multiplier unless they
 * escape to another plane.
 */
export function retributiveStrike(text: string): IDDBAdditionalActivity {
  const strike = text.slice(Math.max(0, text.lastIndexOf("Retributive Strike.")));
  const multiplier = String.raw`(\d+)\s*(?:x|×|times)\s*the number of charges`;
  const failed = strike.slice(Math.max(0, strike.search(/On a failed save/i)));
  const bands = [...failed.matchAll(new RegExp(multiplier, "gi"))].map((match) => match[1]);
  const self = new RegExp(`equal to ${multiplier}`, "i").exec(strike)?.[1] ?? "16";
  const nearest = bands[0] ?? "4";
  const bandText = bands.length > 1
    ? `${bands[0]}x charges within 10 ft, ${bands[1]}x at 11-20 ft, ${bands[2] ?? bands[1]}x at 21-30 ft`
    : `${nearest}x charges`;
  return itemProperty("Retributive Strike", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
    save: { ability: ["dex"], formula: textDC(strike, /DC (\d+) Dexterity/i, "17") },
    damageParts: [DDBEnricherData.basicDamagePart({ customFormula: `${nearest} * @item.uses.value`, types: ["force"] })],
    onSave: "half",
    activationType: "action",
    condition: `Break the staff; it is destroyed. Other creatures in 30 ft: ${bandText}. You take ${self}x charges unless you escape to another plane (50%)`,
    template: { type: "radius", size: "30" },
    range: { value: null, units: "self" },
    noeffect: true,
  });
}

/** A cast activity's spell name without the "(Drown) (Legacy)" DDB adds to an item spell. */
export function itemCastSpellName(activity: I5eActivity): string {
  // straight apostrophes, so a curly one in DDB's spell name still matches the enricher's list
  return (activity.name ?? "").replace(/\s*\(.*\)\s*$/, "").replace(/[\u2018\u2019]/g, "'");
}

interface IItemCastCharge {
  spell: string;
  /** item charges the cast spends, or a formula ("@item.uses.max" for a reuse after days) */
  charges: number | string;
  /** the item's printed save DC */
  dc?: number;
}

/**
 * Makes the cast activities of the listed spells, the item parse's ("Spell (Item)") or an
 * enricher's own, spend the item's charges, and gives them the item's save DC: a cast DDB ships
 * can spend nothing, or its own use when the item reads as per-spell. Run from `cleanup`.
 */
export function setItemCastCharges(
  data: { system?: { activities?: Record<string, I5eActivity> } },
  casts: IItemCastCharge[],
): void {
  for (const activity of Object.values(data.system?.activities ?? {})) {
    if (activity.type !== "cast") continue;
    const cast = casts.find((entry) => entry.spell === itemCastSpellName(activity));
    if (!cast) continue;
    activity.uses = { spent: 0, max: "", recovery: [] };
    foundry.utils.setProperty(activity, "consumption.targets", [
      { type: "itemUses", target: "", value: `${cast.charges}`, scaling: { mode: "", formula: "" } },
    ]);
    if (cast.dc !== undefined) setItemCastDC(activity, cast.dc);
  }
}

/**
 * Makes a named activity spend nothing when the item has a cast of `spell`, so a utility describing
 * how the item produces the spell and the cast do not both spend the charge. Run from `cleanup`,
 * after `setItemCastCharges`.
 */
export function freeActivityWhenCast(
  data: { system?: { activities?: Record<string, I5eActivity> } },
  name: string,
  spell: string,
): void {
  const activities = Object.values(data.system?.activities ?? {});
  if (!activities.some((activity) => activity.type === "cast" && itemCastSpellName(activity) === spell)) return;
  const activity = activities.find((candidate) => candidate.name === name);
  if (activity) foundry.utils.setProperty(activity, "consumption.targets", []);
}

/** Overrides a cast's save DC, keeping any attack bonus override it already has. */
function setItemCastDC(activity: I5eActivity, dc: number): void {
  const attack = foundry.utils.getProperty(activity, "spell.challenge.attack") as string | null | undefined;
  foundry.utils.setProperty(activity, "spell.challenge", { save: `${dc}`, attack: attack ?? null, override: true });
}

function setItemCastAttack(activity: I5eActivity, attack: number): void {
  const save = foundry.utils.getProperty(activity, "spell.challenge.save") as string | null | undefined;
  foundry.utils.setProperty(activity, "spell.challenge", { attack: `${attack}`, save: save ?? null, override: true });
}

interface IItemCastDetails {
  activation?: Omit<I5eActivityActivation, "override">;
  range?: { value: string; units: TDistanceUnit; special?: string };
  /** the item's printed save DC */
  dc?: number;
  /** the item's printed fixed spell attack bonus ("spell attack bonus +8") */
  attack?: number;
  /** the spell level the item casts it at ("as a 4th-level spell") */
  level?: number;
  /** spell properties the item's casting ignores ("does not require concentration") */
  ignoreProperties?: string[];
  /** the cast spell's duration ("lasts for 1 minute") */
  duration?: Omit<I5eActivityDuration, "override">;
  /** the cast spell's target ("the target is any other speaking stone") */
  target?: Omit<I5eActivityTarget, "override">;
  /** false keeps the cast out of the spellbook, for a cast that is only a result of another activity */
  spellbook?: boolean;
  /**
   * the only options the cast spell offers (enchantment profile, activity or applied effect names),
   * for an item limited to some of a spell's options (Alter Self's Change Appearance); applied to the
   * cached spell when dnd5e creates it (`hooks/init/castProfiles.ts`)
   */
  profiles?: string[];
}

/**
 * Sets how the listed spells' cast activities cast, for an item that changes how a spell is cast
 * ("use a bonus action to cast") or limits it ("targets only spiders"): dnd5e copies an overridden
 * activation and range onto the cast spell. A cast DDB ships can carry no save DC. Run from
 * `cleanup`.
 */
export function setItemCastDetails(
  data: { system?: { activities?: Record<string, I5eActivity> } },
  spells: Record<string, IItemCastDetails>,
): void {
  for (const activity of Object.values(data.system?.activities ?? {})) {
    if (activity.type !== "cast") continue;
    const details = spells[itemCastSpellName(activity)];
    if (!details) continue;
    if (details.activation) {
      foundry.utils.setProperty(activity, "activation", { ...details.activation, override: true });
    }
    if (details.range) {
      foundry.utils.setProperty(activity, "range", { special: "", ...details.range, override: true });
    }
    if (details.dc !== undefined) setItemCastDC(activity, details.dc);
    if (details.attack !== undefined) setItemCastAttack(activity, details.attack);
    if (details.level !== undefined) foundry.utils.setProperty(activity, "spell.level", details.level);
    if (details.ignoreProperties?.length) {
      // a cast with no list yet ignores the components, as itemCast and the item-spell path set
      const current = (foundry.utils.getProperty(activity, "spell.properties") ?? ["vocal", "somatic", "material"]) as string[];
      foundry.utils.setProperty(activity, "spell.properties", [...new Set([...current, ...details.ignoreProperties])]);
    }
    if (details.duration) foundry.utils.setProperty(activity, "duration", { ...details.duration, override: true });
    if (details.target) foundry.utils.setProperty(activity, "target", { ...details.target, override: true });
    if (details.spellbook !== undefined) foundry.utils.setProperty(activity, "spell.spellbook", details.spellbook);
    if (details.profiles?.length) foundry.utils.setProperty(activity, "flags.ddbimporter.castProfiles", details.profiles);
  }
}

/**
 * Makes the listed casts spend a resource feature of the wearer's own instead of anything of the item's
 * ("spend 2 sorcery points to cast guiding bolt"). `resource` is the feature's type-qualified
 * identifier ("feat:sorcery-points"), which the consumption linking pass resolves on import
 * (`replaceActivityUses`) and dnd5e resolves on an item dropped from a compendium. Run from `cleanup`.
 */
export function setItemCastResource(
  enricher: DDBEnricherData,
  spells: Record<string, { resource: string; value: number }>,
): void {
  let linked = false;
  for (const activity of Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
    if (activity.type !== "cast") continue;
    const cost = spells[itemCastSpellName(activity)];
    if (!cost) continue;
    activity.uses = { spent: 0, max: "", recovery: [] };
    foundry.utils.setProperty(activity, "consumption.targets", [
      { type: "itemUses", target: cost.resource, value: `${cost.value}`, scaling: { mode: "", formula: "" } },
    ]);
    linked = true;
  }
  if (linked) foundry.utils.setProperty(enricher.data, "flags.ddbimporter.replaceActivityUses", true);
}

/**
 * Makes the listed casts spend one of the wielder's spell slots of the given level, or a higher
 * one, instead of anything of the item's ("expend a ranger spell slot to cast hunter's mark", "cast
 * these spells as if you had them prepared"). The cached spell a cast makes spends its cast's
 * consumption, never a slot of its own, so the slot is the cast's target. Run from `cleanup`.
 */
export function setItemCastSpellSlot(
  data: { system?: { activities?: Record<string, I5eActivity> } },
  spells: Record<string, number>,
): void {
  for (const activity of Object.values(data.system?.activities ?? {})) {
    if (activity.type !== "cast") continue;
    const level = spells[itemCastSpellName(activity)];
    if (level === undefined) continue;
    activity.uses = { spent: 0, max: "", recovery: [] };
    foundry.utils.setProperty(activity, "consumption.targets", [
      { type: "spellSlots", target: `${level}`, value: "1", scaling: { mode: "level", formula: "" } },
    ]);
    // a cast spell scales only as its cast allows; a blank max offers every slot from the spell's level up
    foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "" });
  }
}

/**
 * Sets the uses of the cast activities the item parse built for its spells (named "Spell (Item)"):
 * a listed spell is cast `max` times (once by default, or a formula such as "@prof") per `period`
 * from the activity's own uses, and `unlimited` spells (a cantrip) spend nothing. Run from an
 * enricher's `cleanup`, after the casts exist.
 */
export function setItemCastUses(
  data: { system?: { activities?: Record<string, I5eActivity> } },
  { limited = [], unlimited = [], period = "dawn", max = "1" }: { limited?: string[]; unlimited?: string[]; period?: TLimitedUsePeriod; max?: string },
): void {
  for (const activity of Object.values(data.system?.activities ?? {})) {
    if (activity.type !== "cast") continue;
    const name = itemCastSpellName(activity);
    if (unlimited.includes(name)) {
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", []);
    } else if (limited.includes(name)) {
      activity.uses = { spent: 0, max, recovery: [{ period, type: "recoverAll" }] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
  }
}

/**
 * Gives the listed casts one use of their own that nothing restores ("can't be used again until 10
 * days have passed", a period dnd5e lacks), restored by hand. Pair it with `retainActivityUseSpent`
 * so a re-import keeps the spent use. Run from `cleanup`.
 */
export function setItemCastManualUse(
  data: { system?: { activities?: Record<string, I5eActivity> } },
  spells: string[],
): void {
  for (const activity of Object.values(data.system?.activities ?? {})) {
    if (activity.type !== "cast" || !spells.includes(itemCastSpellName(activity))) continue;
    activity.uses = { spent: 0, max: "1", recovery: [] };
    foundry.utils.setProperty(activity, "consumption.targets", [
      { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
    ]);
  }
}

/**
 * After moving a once-per-dawn cast onto its own use, the item's parsed dawn use is spent by nothing:
 * carry its spent count onto the cast and clear it. The item-spell path can already have cleared the
 * item's count on a character import, so DDB's `limitedUse.numberUsed` is the fallback.
 */
export function moveItemUseToCast(enricher: DDBEnricherData, spell: string, spentOverride?: number): void {
  const data = enricher.data as { system?: { uses?: Partial<I5eSystemLimitedUses>; activities?: Record<string, I5eActivity> } };
  const activities = Object.values(data.system?.activities ?? {});
  if (activities.some((activity) => activity.consumption?.targets?.some((target) => target.type === "itemUses"))) return;
  const spent = spentOverride ?? itemSpentCount(enricher);
  for (const activity of activities) {
    if (activity.type === "cast" && itemCastSpellName(activity) === spell && activity.uses) activity.uses.spent = Math.min(spent, 1);
  }
  if (data.system) data.system.uses = { spent: 0, max: "", recovery: [] };
}

/**
 * Whether a character import gave the item a nickname (DDB's custom name), which stays its name: an
 * enricher that names the item after its family only does so without one.
 */
export function hasNickname(enricher: DDBEnricherData): boolean {
  const parser = enricher.ddbParser as DDBItem | undefined;
  return Boolean(parser?.ddbName && parser.name && parser.name !== parser.ddbName);
}

/**
 * The item's spent uses, or DDB's count when the parse already cleared the item's uses:
 * limitedUse.numberUsed on a character's item, chargesUsed on a party inventory item.
 */
export function itemSpentCount(enricher: DDBEnricherData): number {
  const uses = (enricher.data.system as { uses?: Partial<I5eSystemLimitedUses> } | undefined)?.uses;
  const parser = enricher.ddbParser as DDBItem | undefined;
  return Number(uses?.spent || parser?.ddbItem?.limitedUse?.numberUsed || parser?.ddbItem?.chargesUsed || 0);
}

interface IOwnUseCast extends IItemCastDetails {
  spell: string;
  /** cast at will ("you can cast mage hand"), spending nothing */
  atWill?: boolean;
  /** when its own use comes back, "dawn" by default ("until you finish a long rest": "lr") */
  period?: TLimitedUsePeriod;
}

/**
 * The casts an item makes once per dawn each on their own use ("Once the rune has been invoked, it
 * can't be invoked again until the next dawn"; a cast's `period` for another recovery) or at will,
 * for the spells DDB did not ship. Pair
 * with `finishOwnUseCasts` in `cleanup`, which also settles shipped casts.
 */
export function ownUseCasts(enricher: DDBEnricherData, casts: IOwnUseCast[]): IDDBAdditionalActivity[] {
  const shipped = shippedItemSpellNames(enricher);
  return casts
    .filter((cast) => !shipped.includes(cast.spell))
    .map((cast) => itemCast(cast.spell, { dc: cast.dc, level: cast.level, ...(cast.atWill ? {} : { perPeriod: cast.period ?? "dawn" }) }));
}

/**
 * Settles `ownUseCasts` casts, built or shipped: their own dawn use or none, the item's DC and
 * casting changes, and a shipped cast's spent item use moved onto it. DDB's live records can carry
 * that dawn use as the item's, spent by the parsed activity describing the invocation: once a
 * limited cast exists, EVERY non-cast activity stops spending item uses, the enricher's own
 * included, so an item whose other features spend its uses or charges cannot use this. Run from
 * `cleanup`, after any `dropCastFallback`: a cast of a missing spell counts as present here, so a
 * fallback named other than "Cast <Spell>" must remove it first or the item's use goes with it.
 */
export function finishOwnUseCasts(enricher: DDBEnricherData, casts: IOwnUseCast[]): void {
  const limited = casts.filter((cast) => !cast.atWill).map((cast) => cast.spell);
  setItemCastUses(enricher.data, { unlimited: casts.filter((cast) => cast.atWill).map((cast) => cast.spell) });
  for (const period of new Set(casts.filter((cast) => !cast.atWill).map((cast) => cast.period ?? "dawn"))) {
    setItemCastUses(enricher.data, {
      limited: casts.filter((cast) => !cast.atWill && (cast.period ?? "dawn") === period).map((cast) => cast.spell),
      period,
    });
  }
  setItemCastDetails(enricher.data, Object.fromEntries(casts.map(({ spell, atWill: _atWill, period: _period, ...details }) => [spell, details])));
  const activities = Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
  // our own cast left unlinked by a missing spell leaves the item its dawn use; DDB's shipped spell
  // the compendium lacks is a cast marked missingSpell, which the item parse turns into a "Cast
  // <Spell>" utility keeping the cast's uses, so it takes the item's use like a linked cast
  const present = limited.filter((spell) => activities.some((activity) => activity.type === "cast"
    && itemCastSpellName(activity) === spell
    && (Boolean(foundry.utils.getProperty(activity, "spell.uuid"))
      || foundry.utils.hasProperty(activity, "flags.ddbimporter.missingSpell"))));
  if (present.length === 0) return;
  for (const activity of activities) {
    if (activity.type === "cast" || !activity.consumption?.targets?.length) continue;
    activity.consumption.targets = activity.consumption.targets.filter((target) => target.type !== "itemUses");
  }
  // DDB's one use can stand for several casts: hand its spent count out one per spell, in order,
  // rather than marking every cast spent; a spell missing from the compendium takes its share on
  // its "Cast <Spell>" fallback, which dropOwnUseCastFallbacks then keeps
  const spent = itemSpentCount(enricher);
  // a cast still spending item uses keeps the item's count (moveItemUseToCast leaves it), so no
  // fallback may take a share of it as well
  const itemKeepsUses = activities.some((activity) => activity.consumption?.targets?.some((target) => target.type === "itemUses"));
  limited.forEach((spell, index) => {
    const share = index < spent ? 1 : 0;
    if (present.includes(spell)) {
      moveItemUseToCast(enricher, spell, share);
      return;
    }
    if (itemKeepsUses) return;
    const fallback = activities.find((activity) => activity.type !== "cast" && activity.name === `Cast ${spell}`);
    if (fallback?.uses) fallback.uses.spent = share;
  });
}

/**
 * Keeps either the spell's cast or the named fallback activity (a utility describing the casting
 * and spending what the cast would): once a cast, built or shipped, links to a spell the fallback
 * goes; without the spell in the compendium the unlinked cast goes instead (a cast with no spell
 * throws when used) and the fallback keeps the item usable. Run from `cleanup`.
 */
export function dropCastFallback(enricher: DDBEnricherData, spell: string, fallback: string): void {
  const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
  const isCast = (activity: I5eActivity) => activity.type === "cast" && itemCastSpellName(activity) === spell;
  const linked = (activity: I5eActivity) => Boolean(foundry.utils.getProperty(activity, "spell.uuid"));
  const resolved = Object.values(activities).some((activity) => isCast(activity) && linked(activity));
  for (const [id, activity] of Object.entries(activities)) {
    const unlinkedCast = isCast(activity) && !linked(activity);
    const spentFallback = resolved && activity.type !== "cast" && activity.name === fallback;
    if (unlinkedCast || spentFallback) delete activities[id];
  }
}

/**
 * A "Cast <Spell>" utility per `ownUseCasts` cast, a limited one on its own use with the cast's
 * period and an at-will one spending nothing, to stand in for a spell missing from the compendium
 * (DDB's shipped cast then builds no activity, and ours stays unlinked). Pair with
 * `dropOwnUseCastFallbacks` in `cleanup`, after `finishOwnUseCasts`.
 */
export function ownUseCastFallbacks(casts: IOwnUseCast[]): IDDBAdditionalActivity[] {
  return casts.map((cast) => magicFallback(itemFeature(`Cast ${cast.spell}`, {
    activationType: cast.activation?.type ?? "action",
    ...(cast.activation?.value ? { activationValue: Number(cast.activation.value) } : {}),
    condition: [
      `Cast ${cast.spell.toLowerCase()}${cast.atWill ? " at will" : ""}${cast.dc ? ` (save DC ${cast.dc})` : ""}`,
      cast.activation?.condition,
    ].filter(Boolean).join(": "),
    ...(cast.atWill ? {} : { period: cast.period ?? "dawn" }),
  }), cast.spell));
}

/**
 * A fallback stands in for a cast, which dnd5e hides where the item's magic is unavailable. It
 * names its spell, so a use spent on it carries over to the cast that replaces it on a re-import
 * (DDBItemImporter.castSpellIdentity).
 */
function magicFallback(fallback: IDDBAdditionalActivity, spell: string): IDDBAdditionalActivity {
  foundry.utils.setProperty(fallback, "overrides.data.visibility.requireMagic", true);
  foundry.utils.setProperty(fallback, "overrides.data.flags.ddbimporter.castSpell", { name: spell, level: null });
  return fallback;
}

/**
 * Drops each `ownUseCastFallbacks` utility whose spell's cast links, and each unlinked cast. When no
 * cast linked, `finishOwnUseCasts` left the item's use in place with nothing spending it: its spent
 * count goes to the fallbacks instead, one each in order, and the item's use is cleared.
 */
export function dropOwnUseCastFallbacks(enricher: DDBEnricherData, casts: IOwnUseCast[]): void {
  for (const cast of casts) dropCastFallback(enricher, cast.spell, `Cast ${cast.spell}`);
  const limited = casts.filter((entry) => !entry.atWill);
  const activities = Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
  if (activities.some((activity) => activity.type === "cast" && limited.some((cast) => cast.spell === itemCastSpellName(activity)))) return;
  const fallbacks = limited
    .map((cast) => activities.find((activity) => activity.type !== "cast" && activity.name === `Cast ${cast.spell}`))
    .filter((activity): activity is I5eActivity => Boolean(activity?.uses));
  if (fallbacks.length === 0) return;
  const spent = itemSpentCount(enricher);
  fallbacks.forEach((activity, index) => {
    activity.uses!.spent = index < spent ? 1 : 0;
  });
  const system = enricher.data.system as { uses?: Partial<I5eSystemLimitedUses> };
  system.uses = { spent: 0, max: "", recovery: [] };
  // the parsed utility that spent the cleared pool would fail for want of uses; it stays as a
  // description. A spend on another item (a named target) is left alone.
  for (const activity of activities) {
    if (!activity.consumption?.targets?.length) continue;
    activity.consumption.targets = activity.consumption.targets.filter((target) => target.type !== "itemUses" || Boolean(target.target));
  }
}

/**
 * A "Cast <Spell>" utility per spell an item casts on its charges or for free, for a spell missing
 * from the compendium (DDB's shipped cast then builds no activity); `charges` is what the cast
 * spends. Pair with `dropCastFallbacks` in `cleanup`.
 */
export function castFallbacks(
  casts: {
    spell: string; charges?: number; dc?: number; condition?: string;
    activationType?: TActivationCost; activationValue?: number; targetCreature?: boolean;
  }[],
): IDDBAdditionalActivity[] {
  return casts.map((cast) => magicFallback(itemFeature(`Cast ${cast.spell}`, {
    activationType: cast.activationType ?? "action",
    ...(cast.activationValue ? { activationValue: cast.activationValue } : {}),
    targetCreature: cast.targetCreature,
    condition: [`Cast ${cast.spell.toLowerCase()}${cast.dc ? ` (save DC ${cast.dc})` : ""}`, cast.condition].filter(Boolean).join(": "),
    ...(cast.charges ? { charges: `${cast.charges}` } : {}),
  }), cast.spell));
}

/** Drops each `castFallbacks` utility whose spell's cast links, and each unlinked cast. */
export function dropCastFallbacks(enricher: DDBEnricherData, spells: string[]): void {
  for (const spell of spells) dropCastFallback(enricher, spell, `Cast ${spell}`);
}

/**
 * A self enchantment that lights a weapon ("flames erupt from the head") or a held item (a lantern
 * spirit): the enchantment carries the item's changes, renames its activity to the way to end it,
 * and has the light as an effect rider, a transferring effect that dnd5e suppresses on the item
 * and applies to the wielder only while the enchantment is active (token light needs an actor
 * effect).
 */
export function litWeaponEnchantment({ name, activity, endName, changes, light, description }: {
  name: string;
  activity: string;
  endName: string;
  changes: IActiveEffectChangeData[];
  light: { bright: number; dim: number; color?: string; animation?: string; angle?: number };
  description: string;
}): IDDBEffectHint[] {
  const helper = DDBEnricherData.ChangeHelper;
  const riderId = utils.namedIDStub(`${name} Light`, { prefix: "ddb" });
  return [
    {
      type: "enchant",
      name,
      activityMatch: activity,
      changes: [
        ...changes,
        helper.overrideChange(endName, 20, "activities[enchant].name"),
      ],
      options: { transfer: false, durationSeconds: null, expiry: null, description },
      data: {
        flags: {
          ddbimporter: {
            effectIdLevel: { min: null, max: null },
            effectRiders: [riderId],
          },
        },
      },
    },
    {
      name: `${name}: Light`,
      options: { transfer: true, durationSeconds: null, expiry: null, description },
      data: { _id: riderId },
      tokenChanges: [
        helper.upgradeChange(light.bright, 20, "token.light.bright"),
        helper.upgradeChange(light.dim, 20, "token.light.dim"),
        ...(light.color ? [helper.overrideChange(light.color, 20, "token.light.color")] : []),
        ...(light.color ? [helper.overrideChange("0.4", 20, "token.light.alpha")] : []),
        ...(light.animation ? [helper.overrideChange(light.animation, 20, "token.light.animation.type")] : []),
        // a cone of light (a bullseye lantern), in degrees
        ...(light.angle ? [helper.overrideChange(`${light.angle}`, 20, "token.light.angle")] : []),
      ],
    },
  ];
}

/**
 * A damage rule bonus for this weapon's own attacks, for extra dice that apply under a condition.
 * It rides an enchantment on the weapon (`weaponDamageEnchantment`), so dnd5e collects it only
 * when that weapon rolls; the conditions are checked at roll time against the roller and the
 * attack. A weapon needing attunement gates the dice on being attuned, which an enchantment is not
 * suppressed by. Typed dice ("1d8[fire]") keep their type: dnd5e splits flavoured terms into their
 * own damage when it aggregates the roll.
 */
export function weaponDamageBonus(
  enricher: DDBEnricherData,
  value: string,
  conditions: IEffectChangeFilter[] = [],
): IActiveEffectChangeData {
  const attunement: IEffectChangeFilter[] = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition?.canAttune
    ? [{ k: "item.attuned", o: "exact", v: true }]
    : [];
  return DDBEnricherData.ChangeHelper.ruleBonusChange("damage", value, {
    conditions: [DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER, ...attunement, ...conditions],
  });
}

/**
 * A change for a passive self-enchantment (`weaponDamageEnchantment`) that applies only while the item
 * is attuned. Enchantments are never suppressed by attunement, unlike transfer effects, so the
 * attunement is a change condition, checked against the item's own roll data.
 */
export function attunedChange(change: IActiveEffectChangeData): IActiveEffectChangeData {
  return { ...change, conditions: DDBEnricherData.ChangeHelper.conditions({ k: "item.attuned", o: "exact", v: true }) };
}

/**
 * The item's own proficiency, only while attuned ("while attuned, you are proficient with this
 * weapon"): an `attunedChange`, which no other item of its kind shares, unlike an actor weapon or
 * armor proficiency.
 */
export function attunedProficiencyChange(): IActiveEffectChangeData {
  return attunedChange(DDBEnricherData.ChangeHelper.overrideChange("1", 20, "system.proficient"));
}

/**
 * A passive enchantment on the weapon itself carrying `weaponDamageBonus` changes: transfer true
 * applies it to its own item, whose rules are collected only for that item's rolls. Open-ended,
 * so durations elsewhere in the item text do not leak onto it.
 */
export function weaponDamageEnchantment(
  name: string,
  changes: IActiveEffectChangeData[],
  { description, disabled = false }: { description: string; disabled?: boolean },
): IDDBEffectHint {
  return {
    type: "enchant",
    name,
    options: { transfer: true, disabled, durationSeconds: null, expiry: null, description },
    changes,
  };
}

/**
 * DDB's unrestricted damage modifiers on this record as roll formulas, "1d8[force]". An untyped
 * ("additional") one has no flavour, so it takes the type of the weapon damage it is added to.
 * Empty when the record carries none: a variant restricting the dice gets a "Restriction:" attack.
 */
export function unrestrictedDamageFormulas(enricher: DDBEnricherData): string[] {
  const modifiers = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition?.grantedModifiers ?? [];
  return modifiers.flatMap((mod) => {
    if (mod.type !== "damage" || mod.restriction || !mod.dice?.diceCount || !mod.dice.diceValue) return [];
    const flavour = CONFIG.DND5E.damageTypes[mod.subType] ? `[${mod.subType}]` : "";
    return [`${mod.dice.diceCount}d${mod.dice.diceValue}${flavour}`];
  });
}

/**
 * DDB's unrestricted damage modifiers on this record as damage parts. An untyped ("additional")
 * one has no type, so it rolls as the weapon's. Empty when the record carries none.
 */
export function unrestrictedDamageParts(enricher: DDBEnricherData): I5eDamagePart[] {
  const modifiers = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition?.grantedModifiers ?? [];
  return modifiers.flatMap((mod) => {
    if (mod.type !== "damage" || mod.restriction || !mod.dice?.diceCount || !mod.dice.diceValue) return [];
    const types = CONFIG.DND5E.damageTypes[mod.subType] ? [mod.subType] : [];
    return [DDBEnricherData.basicDamagePart({ number: mod.dice.diceCount, denomination: mod.dice.diceValue, types })];
  });
}

/**
 * ". Disadvantage on the attack beyond N feet" for a ranged weapon record with a long range, for the
 * activation condition of an activity that carries a shot out to the weapon's long range.
 */
export function longRangeNote(enricher: DDBEnricherData): string {
  const definition = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition;
  return definition?.range && definition.longRange && definition.longRange > definition.range
    ? `. Disadvantage on the attack beyond ${definition.range} feet`
    : "";
}

/**
 * Sets an activity's range to the farthest a ranged weapon record's shot reaches (its long range,
 * else its normal range): dnd5e's activity range has one value, so the normal range goes in the
 * condition (longRangeNote). Records without a range keep the activity's own.
 */
export function setShotRange(enricher: DDBEnricherData, activity: IDDBAdditionalActivity): void {
  const definition = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition;
  const reach = definition?.longRange || definition?.range;
  if (!reach) return;
  foundry.utils.setProperty(activity, "overrides.data.range", { value: String(reach), units: "ft", special: "", override: true });
}

/**
 * Keeps a weapon's side activity off midi's hit path: midi otherwise runs a compatible save, damage
 * or utility after every attack with the weapon, spending its uses on each hit.
 */
export function offMidiHitPath(activity: IDDBAdditionalActivity): IDDBAdditionalActivity {
  foundry.utils.setProperty(activity, "overrides.data.midiProperties.otherActivityCompatible", false);
  return activity;
}

/**
 * A second attack with the weapon whose hits add `parts` to its own damage, for extra dice that
 * apply only on some hits ("the first target hit on each of your turns takes an extra 1d4"). It keeps
 * the weapon's reach or range. `requireMagic` hides it until attuned; `charges` spends item charges,
 * and `scalingMax` lets more charges add dice (scale `parts` with `scalingMode: "whole"`).
 */
export function weaponStrike(name: string, { parts, condition, requireMagic = false, charges, scalingMax }: {
  parts: I5eDamagePart[]; condition: string; requireMagic?: boolean; charges?: number; scalingMax?: string;
}): IDDBAdditionalActivity {
  return {
    init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: itemActivityId(name) },
    build: {
      generateAttack: true,
      generateDamage: true,
      generateActivation: true,
      generateRange: false,
      generateConsumption: false,
      includeBaseDamage: true,
      activationOverride: { type: "action", value: 1, condition },
      noeffect: true,
    },
    overrides: {
      noConsumeTargets: !charges,
      addItemConsume: Boolean(charges),
      ...(charges ? { itemConsumeValue: String(charges) } : {}),
      ...(scalingMax ? { addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: scalingMax } : {}),
      noeffect: true,
      data: {
        ...(requireMagic ? { visibility: { requireMagic: true } } : {}),
        damage: { includeBase: true, parts },
      },
    },
  };
}

/**
 * An activity hint keeping DDB's extra dice off the weapon attack, for an enricher that gates them
 * instead. Only the primary attack is touched, so parsed saves and "Restriction:" attacks keep theirs.
 */
export function noExtraAttackDamage(): IDDBActivityData {
  return { primaryOnly: true, data: { damage: { includeBase: true, parts: [] } } };
}

/**
 * A worn item's Advantage on some abilities' checks that applies only in some of them ("Intelligence
 * or Wisdom checks related to geographical features"): an AC5e opt-in on those abilities' checks,
 * and without AC5e a disabled transfer effect to enable for a qualifying check.
 */
export function optinCheckAdvantage(name: string, abilities: string[], when: string, description: string): IDDBEffectHint[] {
  const helper = DDBEnricherData.ChangeHelper;
  const condition = abilities.map((ability) => `ability.${ability}`).join(" || ");
  return [
    {
      name,
      ac5eOnly: true,
      ac5eChanges: [
        helper.ac5eChange(`optin; ${condition}; name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.check.advantage"),
      ],
      options: { transfer: true, durationSeconds: null, expiry: null, description },
    },
    {
      name,
      ac5eNever: true,
      changes: abilities.map((ability) => helper.abilityCheckRollModeChange(ability, helper.ADVANTAGE)),
      options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
    },
  ];
}

/**
 * A worn item's Advantage on saving throws that applies only against some sources ("saving throws
 * made to resist shadow corruption"): an AC5e opt-in on every save, or only the `abilities` saves when
 * given, and without AC5e a disabled transfer effect, per ability as dnd5e drops a mode on
 * rolls.ability.save for actors without stored roll data, to enable for a qualifying save.
 */
export function optinSaveAdvantage(name: string, when: string, description: string, abilities: string[] = []): IDDBEffectHint[] {
  const helper = DDBEnricherData.ChangeHelper;
  const condition = abilities.map((ability) => `ability.${ability}`).join(" || ");
  const saves = abilities.length > 0 ? abilities : DICTIONARY.actor.abilities.map((ability) => ability.value);
  return [
    {
      name,
      ac5eOnly: true,
      ac5eChanges: [
        helper.ac5eChange(`optin; ${condition ? `${condition}; ` : ""}name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.save.advantage"),
      ],
      options: { transfer: true, durationSeconds: null, expiry: null, description },
    },
    {
      name,
      ac5eNever: true,
      changes: saves.map((ability) => helper.abilitySaveRollModeChange(ability, helper.ADVANTAGE)),
      options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying save.` },
    },
  ];
}

/**
 * A worn item's Advantage on one skill that applies only in some checks ("Perception checks that
 * rely on sight"): an AC5e opt-in in the roll dialog, and without AC5e a disabled transfer effect to
 * enable for a qualifying check.
 */
export function optinSkillAdvantage(name: string, skill: string, when: string, description: string): IDDBEffectHint[] {
  const helper = DDBEnricherData.ChangeHelper;
  return [
    {
      name,
      ac5eOnly: true,
      ac5eChanges: [
        helper.ac5eChange(`optin; skill.${skill}; name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.skill.advantage"),
      ],
      options: { transfer: true, durationSeconds: null, expiry: null, description },
    },
    {
      name,
      ac5eNever: true,
      changes: [helper.rollModeChange(`system.skills.${skill}.roll.mode`, helper.ADVANTAGE)],
      options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
    },
  ];
}

/**
 * A heal of an item's own as `itemProperty` builds its other properties: the user by default
 * (`selfTarget`), healing `part` rather than damage. A heal equal to damage dealt is a "0" part,
 * the amount entered as the situational bonus.
 */
export function itemHeal(name: string, part: I5eDamagePart, options: IItemPropertyOptions): IDDBAdditionalActivity {
  const heal = itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.HEAL, { noeffect: true, ...options });
  // a heal has no damage; itemProperty always sets one
  delete (heal.overrides?.data as Record<string, unknown> | undefined)?.damage;
  return {
    ...heal,
    build: { ...heal.build, generateDamage: false, generateHealing: true, healingPart: part },
  };
}

/**
 * The base weapons of the system's own SRD item pack for a ruleset (`dnd5e.items` for 2014,
 * `dnd5e.equipment24` for 2024) whose weapon type is one of `typeValues` ("simpleM", "martialM"),
 * as forms a weapon can turn into. The pack ships with dnd5e, so it is always there in Foundry;
 * outside it (tests), or if it fails to load, there are no forms. Base weapons are found by the
 * identifiers of their DICTIONARY proficiency names ("war-pick"), which survive translated pack
 * names; magic variants have other identifiers ("longsword-1").
 */
export async function srdWeaponForms({ is2014, typeValues }: { is2014: boolean; typeValues: string[] }): Promise<ITrickWeaponForm[]> {
  const packId = is2014 ? "dnd5e.items" : "dnd5e.equipment24";
  const pack = game.packs?.get(packId);
  if (!pack) return [];
  const identifiers = new Set(DICTIONARY.actor.proficiencies
    .filter((proficiency) => proficiency.type === "Weapon" && proficiency.foundryValue)
    .map((proficiency) => utils.referenceNameString(proficiency.name)));
  try {
    // dnd5e adds system.identifier to every Item index; the cast is because an index entry's type
    // is only declared for packs of documents with subtypes
    const entries = [...(await pack.getIndex())] as { _id: string; type?: string; system?: { identifier?: string } }[];
    const ids = entries
      .filter((entry) => entry.type === "weapon" && identifiers.has(entry.system?.identifier ?? ""))
      .map((entry) => entry._id);
    if (ids.length === 0) return [];
    const documents = await pack.getDocuments({ _id__in: ids }) as Item.Implementation[];
    return documents
      .map((document) => document.toObject() as unknown as I5eWeaponItem)
      .filter((weapon) => typeValues.includes(weapon.system.type?.value ?? ""))
      .map((weapon): ITrickWeaponForm => {
        const base = weapon.system.damage.base;
        const properties = weapon.system.properties ?? [];
        const special = properties.includes("spc")
          ? (weapon.system.description?.value ?? "").split("</p>").find((paragraph) => paragraph.includes("Special"))
          : undefined;
        return {
          label: weapon.name,
          typeValue: weapon.system.type.value,
          baseItem: weapon.system.type.baseItem ?? "",
          // a flat-damage weapon (Blowgun, 1) or one without damage (a 2014 Net) has no dice
          number: base?.number ?? 0,
          denomination: base?.denomination ?? 0,
          bonus: base?.bonus ?? "",
          damageType: base?.types?.[0] ?? "",
          properties: properties.filter((property) => property !== "mgc"),
          mastery: weapon.system.mastery ?? "",
          range: { value: weapon.system.range?.value ?? 5, long: weapon.system.range?.long ?? null, reach: weapon.system.range?.reach ?? null },
          attackType: weapon.system.type.value.endsWith("R") ? "ranged" : "melee",
          special: special?.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  } catch (error) {
    // a throw here would escape the activity's build and drop the item's later activities
    logger.warn(`Unable to load weapon forms from ${packId}`, { error });
    return [];
  }
}

/**
 * A curse's saving throw whose DC starts at `base` and rises by `step` ("a DC 0 Charisma saving
 * throw ... the save DC increases by 2"). The activity's own uses count the rises: the DC is
 * `base + spent * step`, and dnd5e builds the card from the item as it was before the use is spent,
 * so the first save is at `base`. With `spendOnSave` each save spends a use; otherwise the rise
 * comes from using another property, and the use is marked spent by hand. Nothing restores the
 * uses, and they run out where the DC would pass 30. Pair it with `retainActivityUseSpent`.
 */
export function escalatingCurseSave(
  name: string,
  { ability, step, base = 0, condition, spendOnSave = false, itemCounter = false, selfTarget = true, activationType, damageParts, onSave, range, noeffect, data }: {
    ability: string; step: number; base?: number; condition: string; spendOnSave?: boolean;
    /** count on the item's own uses (see `escalatingCurseMax`) instead of the save's, for a DC that
     * many creatures save against but only one event raises */
    itemCounter?: boolean;
    selfTarget?: boolean; activationType?: TActivationCost; damageParts?: I5eDamagePart[];
    onSave?: "half" | "none" | "full"; range?: IItemPropertyOptions["range"]; noeffect?: boolean;
    data?: Partial<I5eActivity>;
  },
): IDDBAdditionalActivity {
  const counter = itemCounter ? "@item.uses.spent" : "@activity.uses.spent";
  const save = itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
    save: { ability: [ability], formula: `${base} + ${counter} * ${step}` },
    condition,
    selfTarget,
    activationType,
    damageParts,
    onSave,
    range,
    noeffect,
    data: { duration: { value: "", units: "inst", special: "", override: true }, ...(data ?? {}) } as Partial<I5eActivity>,
  });
  if (!itemCounter) {
    foundry.utils.setProperty(save, "overrides.data.uses", {
      spent: 0,
      max: escalatingCurseMax(step, base),
      recovery: [],
    });
  }
  return {
    ...save,
    overrides: {
      ...save.overrides,
      noConsumeTargets: itemCounter || !spendOnSave,
      addActivityConsume: !itemCounter && spendOnSave,
    },
  };
}

/** The counter's maximum for `escalatingCurseSave`: enough steps to take the DC to 30. */
export function escalatingCurseMax(step: number, base = 0): string {
  return `${Math.max(1, Math.ceil((30 - base) / step))}`;
}
