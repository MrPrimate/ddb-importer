/**
 * A consumable that spends its own stack (an enricher's `spendOwnQuantity`) names the item's
 * identifier as its `material` target, because the item's id changes when it moves from a
 * compendium onto an actor. dnd5e re-links an identifier to the actor's FIRST item with it, so a
 * second stack of the same item (or the first stack once it is empty) would show and spend the
 * wrong stack.
 *
 * The binding wraps dnd5e's re-link itself (`_remapConsumptionTarget`, internal), as every consumer
 * goes through it: activity preparation (so the use clone, the usage dialog's scaled clone, a cast
 * spell spending its linked item activity, and midi-qol all read the bound target) and the activity
 * sheet, which would otherwise show and save the first stack's id.
 */
export function bindOwnMaterialConsumption() {
  const prototype = dnd5e.dataModels?.activity?.BaseActivityData?.prototype as unknown as {
    _remapConsumptionTarget?: (this: unknown, target: string) => string;
  } | undefined;
  const remap = prototype?._remapConsumptionTarget;
  if (!prototype || !remap) return;
  prototype._remapConsumptionTarget = function (target: string) {
    return ownMaterialTarget(this, target) ?? remap.call(this, target);
  };
  keepPortableTargets();
}

/**
 * The activity sheet submits the selected (re-linked) target, which would replace the stored
 * identifier with this actor's item id; an own-stack target left on its own item keeps the identifier.
 */
function keepPortableTargets() {
  const prototype = dnd5e.applications?.activity?.ActivitySheet?.prototype as unknown as {
    _prepareSubmitData: (this: { activity?: unknown }, ...args: unknown[]) => Record<string, unknown>;
  } | undefined;
  const prepareSubmitData = prototype?._prepareSubmitData;
  if (!prototype || !prepareSubmitData) return;
  prototype._prepareSubmitData = function (...args: unknown[]) {
    const submitData = prepareSubmitData.apply(this, args);
    restoreOwnMaterialIdentifiers(this.activity, submitData);
    return submitData;
  };
}

/** The slice of an activity the binding reads. */
interface IOwnMaterialActivity {
  flags?: { ddbimporter?: { ownMaterial?: boolean } };
  item?: { id?: string | null; identifier?: string; actor?: { items?: { has(id: string): boolean } } | null; system?: { identifier?: string } };
  _source?: { consumption?: { targets?: { type?: string; target?: string }[] } };
}

/**
 * Puts the stored identifier back on submitted targets that still select the activity's own item,
 * where the stored target was that identifier.
 */
export function restoreOwnMaterialIdentifiers(activity: unknown, submitData: Record<string, unknown>): void {
  // the sheet's activity is gone if it was deleted while the sheet was open
  const { flags, item, _source } = (activity ?? {}) as IOwnMaterialActivity;
  if (!flags?.ddbimporter?.ownMaterial || !item?.id) return;
  const targets = foundry.utils.getProperty(submitData, "consumption.targets");
  if (!Array.isArray(targets)) return;
  const identifier = item.identifier ?? item.system?.identifier;
  const stored = _source?.consumption?.targets ?? [];
  (targets as { type?: string; target?: string }[]).forEach((target, index) => {
    if (target?.type !== "material" || target.target !== item.id) return;
    if (identifier && stored[index]?.type === "material" && stored[index]?.target === identifier) target.target = identifier;
  });
}

/**
 * The id of the activity's own item when the activity spends its own stack (`ownMaterial`), the
 * target is that item's identifier as a material target only, and the item is on an actor; otherwise
 * null, leaving the target
 * to dnd5e. Only prepared data changes, so the stored identifier still works after the item moves to
 * another actor.
 */
export function ownMaterialTarget(activity: unknown, target: string): string | null {
  const { flags, item, _source } = activity as IOwnMaterialActivity;
  if (!flags?.ddbimporter?.ownMaterial || !target) return null;
  // dnd5e re-links on `item.identifier`, which falls back to the slugged name when the field is blank
  const identifier = item?.identifier ?? item?.system?.identifier;
  const id = item?.id;
  if (!id || !identifier || target !== identifier || !item?.actor?.items?.has(id)) return null;
  // the re-link sees no target type, so a row of another type naming the identifier (an item-uses
  // charge from another copy) leaves the whole activity to dnd5e
  const sameIdentifier = (_source?.consumption?.targets ?? []).filter((stored) => stored.target === identifier);
  return sameIdentifier.every((stored) => stored.type === "material") ? id : null;
}
