import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Crimson Blade (Monsters of Drakkenheim), one record per sword: +2 (DDB's). A hit on a creature
 * that isn't a Construct or Undead deals an extra 3d6 Necrotic and heals you by the Necrotic damage
 * dealt: DDB's restricted attack carrying the 3d6 is kept as the attack to use in place of the
 * plain one against such a creature, shown only while attuned, with the healing in its condition
 * (by hand). The curse is narrative. The unchosen root record imports as
 * DDB's consumable.
 */
export default class CrimsonBlade extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    if (this.data.type !== "weapon") return;
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "attack" || !(activity.name ?? "").startsWith("Restriction:")) continue;
      activity.name = "Crimson Strike";
      activity.activation = {
        type: "action",
        value: 1,
        condition: "Use in place of the plain attack against a creature that isn't a Construct or Undead: you regain Hit Points equal to the Necrotic damage dealt",
        override: true,
      } as I5eActivity["activation"];
      foundry.utils.setProperty(activity, "visibility.requireMagic", true);
    }
  }

}
