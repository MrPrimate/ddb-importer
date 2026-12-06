import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Riff's Dimensional Ripper (The Griffon's Saddlebag: Book Two): a dagger with 4 charges, 1d4 back at
 * dawn (DDB's). Within 5 feet of a creature at least one size larger, an action and a charge slip you
 * through a planar tear to the space opposite it (Planar Tear), then one attack with the dagger against
 * it (Tear Strike: an extra 1d6 force on a hit, and it can't take reactions until the end of your
 * turn). Moving more than 20 feet this way returns you to your space for 4d6 force and wastes the
 * action (Shunted). DDB's restricted attacks are replaced.
 */
export default class RiffsDimensionalRipper extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const tear = itemFeature("Planar Tear", {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      activationType: "action",
      condition: "While holding the dagger within 5 feet of a creature at least one size larger than you: reappear in an unoccupied space within 5 feet of it on its opposite side, then make the Tear Strike. Moving more than 20 feet this way shunts you back instead",
      charges: "1",
      range: { value: "20", units: "ft" },
    });
    foundry.utils.setProperty(tear, "overrides.data.teleport", { override: true, units: "ft", value: "20" });
    return [
      tear,
      itemActivity("Tear Strike", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "special",
        activationCondition: "Immediately after the Planar Tear, against the creature you slipped past: on a hit it also can't take reactions until the end of your turn",
        data: {
          attack: { type: { value: "melee", classification: "weapon" } },
          damage: { includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["force"] })] },
          duration: { value: "", units: "inst", special: "", override: true },
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        includeBaseDamage: true,
        generateRange: false,
      }),
      itemProperty("Shunted", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["force"] })],
        activationType: "special",
        condition: "The Planar Tear would move you more than 20 feet: you reappear in your original space and the action is wasted",
        selfTarget: true,
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

}
