import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemHeal } from "./_ItemActivities";

/**
 * Weapon of Living Through It (Faster, Purple Worm! Everybody Dies, Vol. 1), every weapon record:
 * while you hold it, +5 to AC (a transfer effect while equipped) and 5 Temporary Hit Points that last
 * until they are spent or you finish a Long Rest.
 */
export default class WeaponOfLivingThroughIt extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Living Through It", DDBEnricherData.basicDamagePart({ bonus: "5", types: ["temphp"] }), {
        condition: "While holding the weapon. They last until depleted or you finish a Long Rest",
        selfTarget: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Living Through It",
      options: { transfer: true, description: "While holding the weapon you have a +5 bonus to AC and sound wildly overconfident." },
      changes: [DDBEnricherData.ChangeHelper.signedAddChange("5", 20, "system.attributes.ac.bonus")],
    }];
  }

}
