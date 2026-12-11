import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Hunter's Coat (Explorer's Guide to Wildemount): +1 AC (DDB's) and 3 charges, 1d3 back at dawn
 * (DDB's uses). When you hit a creature that doesn't have all its hit points, 1 charge deals an
 * extra 1d10 necrotic damage.
 */
export default class HuntersCoat extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Hunter's Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When you hit a creature that doesn't have all its hit points with an attack",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "necrotic" })],
        charges: "1",
        range: specialRange(""),
        noeffect: true,
      }),
    ];
  }

}
