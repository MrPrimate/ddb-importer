import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Seraphim's Stiletto (The Griffon's Saddlebag: Book Two), a dagger for a good creature: a pool of 20
 * hit points (the item's uses) refilled at dawn. An action touches a creature you can see within 5
 * feet and restores hit points from the pool (Healing Touch); a melee hit on an undead can spend hit
 * points from it for twice that in extra radiant damage (Radiant Purge). Both scale to the hit points
 * spent.
 */
export default class SeraphimsStiletto extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemHeal("Healing Touch", DDBEnricherData.basicDamagePart({ customFormula: "@scaling", types: ["healing"] }), {
        activationType: "action",
        condition: "Touch the dagger to a creature you can see and speak its command word; scale this to the hit points you take from the pool",
        range: { value: "5", units: "ft" },
        charges: "1",
        scalingMax: "20",
        data: instant,
      }),
      itemProperty("Radiant Purge", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "2 * @scaling", types: ["radiant"] })],
        activationType: "special",
        condition: "You hit an undead creature with a melee attack using the dagger: spend hit points from the pool as part of the attack; scale this to the hit points spent",
        range: { value: null, units: "spec", special: "The undead creature hit" },
        charges: "1",
        scalingMax: "20",
        noeffect: true,
        data: instant,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "20", [{ period: "dawn", type: "recoverAll" }]);
  }

}
