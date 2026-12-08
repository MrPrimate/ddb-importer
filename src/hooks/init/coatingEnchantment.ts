import logger from "../../lib/Logger";

/**
 * Coatings (Basic Poison) are enchantments an importer item applies to a weapon or ammunition, flagged
 * `flags.ddbimporter.coating` with the limits of each item type it coats: the most pieces of a stack
 * (one weapon, three pieces of ammunition) and the damage types a weapon must deal (the 2014 vial's
 * slashing or piercing). dnd5e's own restriction checks only the item type and lets one use's card
 * enchant any number of items, so before a coating applies this refuses an empty or larger stack,
 * another damage type or a second item for the same use; once it lands, it marks the card used and
 * removes a coating the item already carried instead of stacking a second set of riders on it.
 */
export function limitCoatings() {
  Hooks.on<"dnd5e.preApplyEnchantment">("dnd5e.preApplyEnchantment", (item, enchantmentData, { activity, chatMessage }) =>
    applyCoating(item, enchantmentData, { used: coatingUsed(activity, chatMessage) }));
  Hooks.on<"dnd5e.applyEnchantment">("dnd5e.applyEnchantment", (item, enchantment, { chatMessage }) => {
    void settleCoating(item, enchantment, chatMessage);
  });
}

interface ICoatingLimit {
  /** the most pieces of a stack one coat covers */
  maxQuantity?: number;
  /** a weapon must deal one of these */
  damageTypes?: string[];
}

interface ICoatedItem {
  type?: string;
  system?: {
    quantity?: number;
    damage?: { base?: { types?: Iterable<string> } };
    activities?: Iterable<{ type?: string; damage?: { parts?: Iterable<{ types?: Iterable<string> }> } }>;
  };
  effects?: Iterable<{ id?: string | null; type?: string; flags?: object }>;
  deleteEmbeddedDocuments?: (type: "ActiveEffect", ids: string[]) => Promise<unknown>;
}

interface ICoatingMessage {
  uuid?: string | null;
  isAuthor?: boolean;
  flags?: { ddbimporter?: { coated?: boolean } };
  update?: (data: { "flags.ddbimporter.coated": boolean }) => Promise<unknown>;
}

interface IEnchantmentEffect {
  id?: string | null;
  flags?: object;
  system?: { origin?: { message?: string | null } };
}

const isCoating = (effect: { flags?: object } | null | undefined) =>
  Boolean(effect && foundry.utils.getProperty(effect, "flags.ddbimporter.coating"));

/**
 * Whether the use behind a card has coated something already: the card is marked once a coating from it
 * lands, and until that mark is saved (or when this user may not save it) dnd5e's registry of what the
 * activity has enchanted, on any actor or world item, holds the coating with the card as its origin.
 */
export function coatingUsed(activity: { uuid?: string } | null | undefined, chatMessage: unknown): boolean {
  const message = chatMessage as ICoatingMessage | null | undefined;
  if (!message?.uuid) return false;
  if (message.flags?.ddbimporter?.coated) return true;
  if (!activity?.uuid) return false;
  const applied = (dnd5e.registry.enchantments.applied(activity.uuid) ?? []) as IEnchantmentEffect[];
  return applied.some((effect) => isCoating(effect) && effect.system?.origin?.message === message.uuid);
}

/** The damage types a weapon deals: its base damage and its attacks' own parts. */
function weaponDamageTypes(item: ICoatedItem): Set<string> {
  const types = new Set(item.system?.damage?.base?.types ?? []);
  for (const activity of item.system?.activities ?? []) {
    if (activity.type !== "attack") continue;
    for (const part of activity.damage?.parts ?? []) {
      for (const type of part.types ?? []) types.add(type);
    }
  }
  return types;
}

/**
 * Checks a coating about to be applied to `item`. False refuses it (dnd5e then creates nothing);
 * anything else lets it apply. `used` is whether the same use has coated something already.
 */
export function applyCoating(item: unknown, enchantmentData: unknown, { used = false } = {}): false | void {
  const coating = foundry.utils.getProperty(enchantmentData as object, "flags.ddbimporter.coating") as Record<string, ICoatingLimit> | undefined;
  if (!coating) return;
  const target = item as ICoatedItem;
  const limit = coating[target.type ?? ""] ?? {};

  const quantity = Number(target.system?.quantity ?? 1);
  if (quantity < 1) {
    ui.notifications?.warn("There is nothing left in that stack to coat.");
    return false;
  }
  if (limit.maxQuantity && quantity > limit.maxQuantity) {
    ui.notifications?.warn(`A coat covers at most ${limit.maxQuantity}: split the stack first.`);
    return false;
  }
  if (limit.damageTypes?.length) {
    const types = weaponDamageTypes(target);
    if (!limit.damageTypes.some((type) => types.has(type))) {
      ui.notifications?.warn(`Only a weapon dealing ${limit.damageTypes.join(" or ")} damage can be coated.`);
      return false;
    }
  }
  if (used) {
    ui.notifications?.warn("That coat is already applied: one use coats one weapon or one set of ammunition.");
    return false;
  }
}

/**
 * After a coating lands on `item` (the actor's copy, when it was dropped from a compendium): marks its card
 * used, and removes the item's earlier coatings, whose rider copies dnd5e deletes with them. Nothing runs
 * when dnd5e failed to create the coating, so a refused or failed use leaves the earlier coat in place.
 */
export async function settleCoating(item: unknown, enchantment: unknown, chatMessage?: unknown): Promise<void> {
  const created = enchantment as IEnchantmentEffect | null | undefined;
  if (!created?.id || !isCoating(created)) return;
  const message = chatMessage as ICoatingMessage | null | undefined;
  if (message?.update && !message.flags?.ddbimporter?.coated && (message.isAuthor || game.user?.isGM)) {
    await message.update({ "flags.ddbimporter.coated": true })
      .catch((err: unknown) => logger.warn("Unable to mark a coating's card used", err));
  }

  const target = item as ICoatedItem;
  const earlier = [...(target.effects ?? [])]
    .filter((effect) => effect.type === "enchantment" && effect.id && effect.id !== created.id && isCoating(effect))
    .map((effect) => effect.id as string);
  if (earlier.length === 0 || !target.deleteEmbeddedDocuments) return;
  try {
    await target.deleteEmbeddedDocuments("ActiveEffect", earlier);
  } catch (err) {
    logger.warn("Unable to remove an earlier coating", err);
    ui.notifications?.warn("The earlier coating could not be removed: delete it from the item by hand.");
  }
}
