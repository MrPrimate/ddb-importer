/**
 * An item that requires attunement keeps its activities' magic for an attuned wielder: dnd5e hides an
 * activity flagged requireMagic, but a weapon's attack stays usable unattuned and its card still offers
 * every effect linked to it (Star of Iron's hex). The parser flags such applied effects
 * `flags.ddbimporter.requireMagic`, and this drops them from the usage card while the item's magic is
 * unavailable (unattuned, or under antimagic).
 */
export function gateMagicEffects() {
  Hooks.on<"dnd5e.preCreateUsageMessage">("dnd5e.preCreateUsageMessage", (activity, messageConfig) =>
    dropUnavailableMagicEffects(activity, messageConfig));
}

interface IGatedActivity {
  item?: {
    system?: { magicAvailable?: boolean };
    effects?: { get: (id: string) => unknown };
  } | null;
  applicableEffects?: { _id?: string; uuid?: string | null; relativeUUID?: string }[] | null;
}

/** Removes the item's requireMagic effects from a usage message's offered effects when its magic is unavailable. */
export function dropUnavailableMagicEffects(activity: unknown, messageConfig: unknown): void {
  const gated = activity as IGatedActivity;
  if (gated.item?.system?.magicAvailable !== false) return;
  const offered = foundry.utils.getProperty(messageConfig as object, "data.system.effects") as string[] | undefined;
  if (!Array.isArray(offered) || offered.length === 0) return;

  const blocked = new Set((gated.applicableEffects ?? [])
    .filter((applied) => !applied.uuid && applied._id
      && foundry.utils.getProperty(gated.item?.effects?.get(applied._id) as object ?? {}, "flags.ddbimporter.requireMagic"))
    .map((applied) => applied.relativeUUID ?? `.ActiveEffect.${applied._id}`));
  if (blocked.size === 0) return;
  foundry.utils.setProperty(messageConfig as object, "data.system.effects", offered.filter((uuid) => !blocked.has(uuid)));
}
