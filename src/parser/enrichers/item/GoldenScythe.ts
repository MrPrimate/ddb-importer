import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Golden Scythe (Flee, Mortals!): a hit can deal an extra 3d8 necrotic, once per short or long rest
 * on DDB's use.
 */
export default class GoldenScythe extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Necrotic Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When you hit with the scythe; roll it as a critical hit when the hit was one",
        charges: "1",
        range: weaponRange(this),
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["necrotic"] })],
        noeffect: true,
        data: {
          duration: instantDuration(),
          // extra damage from the hit, so a critical hit doubles its dice
          damage: damagePatch({ critical: true }),
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "sr", type: "recoverAll" }]);
  }

}
