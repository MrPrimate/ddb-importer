import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { damagePatch, specialRange } from "../data/ActivityShapes";

/**
 * Jaw Breakers (Heliana's Guide to Monster Hunting: Part 2), every weapon record. DDB's magic bonus
 * (+1 Rare, +2 Very Rare) and piercing damage stand. Chomp is the 1d8 extra damage on the second
 * weapon's hit when both weapons of the pair hit the same target while two-weapon fighting, which DDB
 * parsed as a "Restriction:" attack. Swirling Dervish, the Optional Attunement property, is hidden
 * until attuned: an action jump of up to 20 feet (25 Very Rare), attacking each creature passed over
 * (described). DDB's unsuffixed record reads as Rare.
 */
export default class JawBreakers extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const jump = rarityValue(this.recordName, { rare: "20", "very rare": "25" });
    const dervish = itemFeature("Swirling Dervish", {
      activationType: "action",
      condition: `While you wield both jaw breakers: a magically-enhanced jump of up to ${jump} feet in a straight line, ending in an unoccupied space, without provoking opportunity attacks (each foot cleared costs a foot of movement). Make one attack against a creature under you in each 5-foot space you jump over, alternating main-hand and off-hand`,
    });
    foundry.utils.setProperty(dervish, "overrides.data.visibility.requireAttunement", true);
    return [
      itemProperty("Chomp", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["piercing"] })],
        condition: "Two-weapon fighting with the pair, you hit the same target with both weapons: the second weapon's attack deals the extra damage, rolled as a critical if that attack was",
        range: specialRange("The creature you hit"),
        noeffect: true,
        data: { damage: damagePatch({ critical: true }) } as Partial<I5eActivity>,
      }),
      dervish,
    ];
  }

}
