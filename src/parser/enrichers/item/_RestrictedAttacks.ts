// DDBItem.RESTRICTION_PREFIX; importing the parser here would loop back through the enricher barrels
const PREFIX = "Restriction: ";

/**
 * What to do with one of the parser's "Restriction:" attacks: a new name, or null to remove it (its
 * damage rolled by another activity, or by every hit).
 */
type TRestrictionRename = (restriction: string) => string | null | undefined;

/**
 * Renames or removes the parser's "Restriction:" attacks, which DDB builds from restricted damage
 * modifiers ("an extra 3d10 Fire damage if the target is Undead"). `rename` gets the text after the
 * prefix; undefined leaves the attack alone. A renamed attack is instantaneous, as an attack is.
 * Run from an override `func`, after effects have linked by the parser's name.
 */
export function renameRestrictedAttacks(data: IEnricherItems, rename: TRestrictionRename): void {
  const activities = (data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
  for (const [id, activity] of Object.entries(activities)) {
    if (activity.type !== "attack" || !(activity.name ?? "").startsWith(PREFIX)) continue;
    const name = rename((activity.name ?? "").slice(PREFIX.length).trim());
    if (name === undefined) continue;
    if (name === null) {
      delete activities[id];
      continue;
    }
    activity.name = name;
    activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
  }
}

/**
 * Moves the damage of an unconditional "Restriction:" attack ("a creature hit by this weapon takes
 * an extra 1d10 Fire damage") onto the primary attack and removes the restricted attack.
 */
export function foldRestrictedAttack(data: IEnricherItems, restriction: RegExp): void {
  const activities = (data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
  const entries = Object.entries(activities);
  const restricted = entries.find(([, activity]) => activity.type === "attack"
    && (activity.name ?? "").startsWith(PREFIX) && restriction.test(activity.name ?? ""));
  const primary = entries.find(([, activity]) => activity.type === "attack"
    && !(activity.name ?? "").startsWith(PREFIX));
  if (!restricted || !primary) return;
  const attack = primary[1] as I5eAttackActivity;
  const extra = (restricted[1] as I5eAttackActivity).damage?.parts ?? [];
  const parts = [...(attack.damage?.parts ?? []), ...foundry.utils.deepClone(extra)];
  attack.damage = { ...attack.damage, parts } as I5eAttackActivity["damage"];
  delete activities[restricted[0]];
}

/**
 * Makes each "Restriction:" attack that also rolls the weapon's own damage spend one of the item's
 * uses, as the primary attack does. Such an attack is made in place of the plain one (a Giant Slayer
 * Revolver's shot at a Giant), so on a firearm it fires a round from the magazine; a restricted attack
 * rolling only the extra damage is made beside the plain one and spends nothing. Run from an override
 * `func`.
 */
export function restrictedAttacksSpendShot(data: IEnricherItems): void {
  const activities = (data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
  for (const activity of Object.values(activities)) {
    if (activity.type !== "attack" || !(activity.name ?? "").startsWith(PREFIX)) continue;
    if ((activity as I5eAttackActivity).damage?.includeBase !== true) continue;
    const targets = activity.consumption?.targets ?? [];
    if (targets.some((target) => target.type === "itemUses")) continue;
    activity.consumption = {
      ...activity.consumption,
      targets: [...targets, { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
    } as I5eActivity["consumption"];
  }
}
