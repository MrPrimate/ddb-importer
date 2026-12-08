import logger from "../../lib/Logger";

/**
 * Coatings (Basic Poison) are enchantments an importer item applies to a weapon or ammunition, flagged
 * `flags.ddbimporter.coating` with the limits of each item type it coats: the most pieces of a stack
 * (one weapon, three pieces of ammunition) and the damage types a weapon must deal (the 2014 vial's
 * slashing or piercing). dnd5e's own restriction checks only the item type and lets one use's card
 * enchant any number of items, so before a coating applies this refuses an empty or larger stack,
 * another damage type or a second item for the same use; once it lands, its card is marked used and the
 * coating the item already carried is removed instead of stacking a second set of riders on it.
 */
export function limitCoatings() {
  Hooks.on<"dnd5e.preApplyEnchantment">("dnd5e.preApplyEnchantment", (item, enchantmentData, { activity, chatMessage }) =>
    applyCoating(item, enchantmentData, { used: coatingUsed(activity, chatMessage) }));
  Hooks.on<"dnd5e.applyEnchantment">("dnd5e.applyEnchantment", (item, enchantment) => {
    void settleCoating(item, enchantment);
  });
  Hooks.on<"createActiveEffect">("createActiveEffect", (effect, _options, userId) => {
    void markCoatedCard(effect, userId);
  });
  // a rebound dependency (settleCoating) leaves dnd5e's registry tracking the item under the old coat on
  // every client, which would delete the item with it
  Hooks.on<"updateItem">("updateItem", (item, _changes, options) => {
    const previous = (options as { ddbimporter?: { previousDependentOn?: string } }).ddbimporter?.previousDependentOn;
    if (previous) dnd5e.registry.dependents.untrack(previous, item);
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
  effects?: Iterable<IEnchantmentEffect & { type?: string }>;
  flags?: { dnd5e?: { dependentOn?: string } };
  deleteEmbeddedDocuments?: (type: "ActiveEffect", ids: string[]) => Promise<unknown>;
  update?: (data: { "flags.dnd5e.dependentOn": string }, options: { ddbimporter: { previousDependentOn: string } }) => Promise<unknown>;
}

interface ICoatingMessage {
  uuid?: string | null;
  isAuthor?: boolean;
  flags?: { ddbimporter?: { coated?: boolean } };
  update?: (data: { "flags.ddbimporter.coated": boolean }) => Promise<unknown>;
}

interface IEnchantmentEffect {
  id?: string | null;
  type?: string;
  flags?: object;
  system?: { origin?: { message?: string | null } };
  _stats?: { createdTime?: number | null };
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
 * Marks a coating's card used once the coating exists, so a removed coat does not free the card. Every
 * client sees the creation; the active GM writes the mark, or, with no GM, the user who applied it when
 * they may update the card. A player without that right then relies on the registry (coatingUsed).
 */
export async function markCoatedCard(effect: unknown, userId: string): Promise<void> {
  const coat = effect as IEnchantmentEffect | null | undefined;
  if (coat?.type !== "enchantment" || !isCoating(coat) || !coat.system?.origin?.message) return;
  const activeGM = game.users?.activeGM;
  if (activeGM ? activeGM.id !== game.user?.id : userId !== game.user?.id) return;
  const message = fromUuidSync(coat.system.origin.message) as ICoatingMessage | null;
  if (!message?.update || message.flags?.ddbimporter?.coated) return;
  if (!activeGM && !message.isAuthor) return;
  await message.update({ "flags.ddbimporter.coated": true })
    .catch((err: unknown) => logger.warn("Unable to mark a coating's card used", err));
}

/**
 * After a coating lands on `item` (the actor's copy, when it was dropped from a compendium), removes the
 * item's coatings created before it, whose rider copies dnd5e deletes with them; a coating created later
 * by another use is left for that use to keep. A compendium copy depends on the coating it arrived with,
 * and dnd5e deletes the item with that coating, so the copy is first made to depend on the new coating.
 * Nothing runs when dnd5e failed to create the coating, so a refused or failed use leaves the earlier
 * coat in place.
 */
export async function settleCoating(item: unknown, enchantment: unknown): Promise<void> {
  const created = enchantment as IEnchantmentEffect | null | undefined;
  if (!created?.id || !isCoating(created)) return;
  const createdTime = created._stats?.createdTime ?? Infinity;
  const target = item as ICoatedItem;
  const earlier = [...(target.effects ?? [])]
    .filter((effect) => effect.type === "enchantment" && effect.id && effect.id !== created.id && isCoating(effect)
      && (effect._stats?.createdTime ?? 0) <= createdTime)
    .map((effect) => effect.id as string);
  if (earlier.length === 0 || !target.deleteEmbeddedDocuments) return;
  try {
    const dependentOn = target.flags?.dnd5e?.dependentOn;
    if (dependentOn && target.update && earlier.some((id) => dependentOn === id || dependentOn.endsWith(`.ActiveEffect.${id}`))) {
      await target.update(
        { "flags.dnd5e.dependentOn": `.ActiveEffect.${created.id}` },
        { ddbimporter: { previousDependentOn: dependentOn } },
      );
    }
    await target.deleteEmbeddedDocuments("ActiveEffect", earlier);
  } catch (err) {
    logger.warn("Unable to remove an earlier coating", err);
    ui.notifications?.warn("The earlier coating could not be removed: delete it from the item by hand.");
  }
}
