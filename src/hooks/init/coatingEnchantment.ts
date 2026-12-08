/**
 * Coatings (Basic Poison) are enchantments an importer item applies to a weapon or ammunition, flagged
 * `flags.ddbimporter.coating` with the limits of each item type it coats: the most pieces of a stack
 * (one weapon, three pieces of ammunition) and the damage types a weapon must deal (the 2014 vial's
 * slashing or piercing). dnd5e's own restriction checks only the item type and lets one use's card
 * enchant any number of items, so before a coating applies this refuses a larger stack, another damage
 * type or a second item for the same use, and replaces a coating the item already carries instead of
 * stacking a second set of riders on it.
 */
export function limitCoatings() {
  Hooks.on<"dnd5e.preApplyEnchantment">("dnd5e.preApplyEnchantment", (item, enchantmentData, { chatMessage }) =>
    applyCoating(item, enchantmentData, chatMessage?.uuid));
}

interface ICoatingLimit {
  /** the most pieces of a stack one coat covers */
  maxQuantity?: number;
  /** a weapon must deal one of these */
  damageTypes?: string[];
}

interface ICoatedItem {
  type?: string;
  system?: { quantity?: number; damage?: { base?: { types?: Iterable<string> } } };
  actor?: { items?: Iterable<ICoatedItem> } | null;
  effects?: Iterable<{ id?: string | null; type?: string; system?: { origin?: { message?: string | null } } }>;
  deleteEmbeddedDocuments?: (type: "ActiveEffect", ids: string[]) => Promise<unknown>;
}

/**
 * Checks a coating about to be applied to `item` and clears the item's earlier coating. False refuses
 * it (dnd5e then creates nothing); anything else lets it apply.
 */
export function applyCoating(item: unknown, enchantmentData: unknown, messageUuid?: string | null): false | void {
  const coating = foundry.utils.getProperty(enchantmentData as object, "flags.ddbimporter.coating") as Record<string, ICoatingLimit> | undefined;
  if (!coating) return;
  const target = item as ICoatedItem;
  const limit = coating[target.type ?? ""] ?? {};

  const quantity = Number(target.system?.quantity ?? 1);
  if (limit.maxQuantity && quantity > limit.maxQuantity) {
    ui.notifications?.warn(`A coat covers at most ${limit.maxQuantity}: split the stack first.`);
    return false;
  }
  const types = [...(target.system?.damage?.base?.types ?? [])];
  if (limit.damageTypes?.length && !types.some((type) => limit.damageTypes!.includes(type))) {
    ui.notifications?.warn(`Only a weapon dealing ${limit.damageTypes.join(" or ")} damage can be coated.`);
    return false;
  }
  const effects = (owner: ICoatedItem) => [...(owner.effects ?? [])].filter((effect) => effect.type === "enchantment");
  if (messageUuid && [...(target.actor?.items ?? [])].some((owned) =>
    effects(owned).some((effect) => effect.system?.origin?.message === messageUuid))) {
    ui.notifications?.warn("That coat is already applied: one use coats one weapon or one set of ammunition.");
    return false;
  }

  // dnd5e deletes the earlier coating's rider copies with it
  const earlier = effects(target)
    .filter((effect) => foundry.utils.getProperty(effect, "flags.ddbimporter.coating"))
    .map((effect) => effect.id)
    .filter((id): id is string => Boolean(id));
  if (earlier.length > 0) void target.deleteEmbeddedDocuments?.("ActiveEffect", earlier);
}
