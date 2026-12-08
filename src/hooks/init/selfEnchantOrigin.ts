import logger from "../../lib/Logger";

/**
 * A self enchantment (an importer item's own transform or ignite) names the activity that applied it as
 * its origin, and dnd5e finds the applied form to revert or replace (`existingEnchantment`) by that uuid.
 * A copy of the item on another actor, or in the sidebar, keeps the old item's uuid there, so its own
 * activity cannot find the form and a second use stacks another. When an importer item is created, this
 * points such an enchantment's origins at the activity of the same id on the new item.
 */
export function rebaseSelfEnchantments() {
  Hooks.on<"createItem">("createItem", (item, _options, userId) => {
    if (userId !== game.user?.id) return;
    const rebases = selfEnchantRebases(item);
    if (rebases.length === 0) return;
    const previousOrigins = Object.fromEntries(rebases.map(({ _id, previousOrigin }) => [_id, previousOrigin]));
    const updates = rebases.map(({ _id, origin }) => ({ _id, origin, "system.origin.activity": origin }));
    const owner = item as unknown as { updateEmbeddedDocuments: (type: "ActiveEffect", data: object[], options: object) => Promise<unknown> };
    void owner.updateEmbeddedDocuments("ActiveEffect", updates, { ddbimporter: { previousOrigins } })
      .catch((err: unknown) => logger.warn(`Unable to rebase the enchantments of ${item.name}`, err));
  });
  // dnd5e's registry of applied enchantments keeps the old origin's entry on every client
  Hooks.on<"updateActiveEffect">("updateActiveEffect", (effect, _changes, options) => {
    const previous = (options as { ddbimporter?: { previousOrigins?: Record<string, string> } })
      .ddbimporter?.previousOrigins?.[effect.id ?? ""];
    if (previous && effect.uuid) dnd5e.registry.enchantments.untrack(previous, effect.uuid);
  });
}

interface IRebasedItem {
  uuid?: string;
  flags?: { ddbimporter?: object };
  system?: { activities?: { get: (id: string) => IRebasedActivity | undefined } };
  effects?: Iterable<{
    id?: string | null;
    type?: string;
    transfer?: boolean;
    origin?: string | null;
    system?: { origin?: { activity?: string | null } };
  }>;
}

interface IRebasedActivity {
  uuid?: string;
  type?: string;
  enchant?: { self?: boolean };
}

/**
 * The new origins of an importer item's applied self enchantments: an applied (transferred) enchantment
 * whose origin names an activity by an id this item has, as a self enchant activity, under another item's
 * uuid, takes that activity's uuid.
 */
export function selfEnchantRebases(item: unknown): { _id: string; origin: string; previousOrigin: string }[] {
  const target = item as IRebasedItem;
  if (!target.flags?.ddbimporter || !target.uuid) return [];
  const updates: { _id: string; origin: string; previousOrigin: string }[] = [];
  for (const effect of target.effects ?? []) {
    if (effect.type !== "enchantment" || !effect.transfer || !effect.id) continue;
    const origin = effect.origin ?? effect.system?.origin?.activity ?? "";
    const activityId = (/\.Activity\.([^.]+)$/).exec(origin)?.[1];
    if (!activityId) continue;
    const activity = target.system?.activities?.get(activityId);
    if (activity?.type !== "enchant" || !activity.enchant?.self || !activity.uuid || origin === activity.uuid) continue;
    updates.push({ _id: effect.id, origin: activity.uuid, previousOrigin: origin });
  }
  return updates;
}
