import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { activityTemplate, selfRange } from "../data/ActivityShapes";

/**
 * Matalotok: you are immune to cold damage while holding it (DDB's modifier, a transfer effect).
 * Whenever it deals damage to a creature it radiates intense cold in a 30-foot-radius sphere, 3d6
 * cold to each creature in it with no save. DDB restricts the 3d6 to "30-foot-radius sphere", which
 * the parser builds as a second attack; it is the Frost Burst damage activity instead.
 */
export default class Matalotok extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Frost Burst", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["cold"] })],
        condition: "Whenever the hammer deals damage to a creature: each creature within 30 feet of the hammer",
        template: activityTemplate({ type: "radius", size: "30" }),
        range: selfRange(),
        noeffect: true,
      }),
    ];
  }

}
