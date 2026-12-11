import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Weapon of Floating (Faster, Purple Worm! Everybody Dies, Vol. 1), every weapon record: once per Long
 * Rest, a hit subjects you to Levitate for 10 minutes (rising up to 20 feet, ending it as a free
 * action). Floating spends DDB's long rest use and applies the levitation to you.
 */
export default class WeaponOfFloating extends WeaponProperties {

  static FLOAT = "Floating";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(WeaponOfFloating.FLOAT, {
        condition: "You hit a creature with this weapon",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "10" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Levitating",
      activityMatch: WeaponOfFloating.FLOAT,
      options: {
        transfer: false,
        description: "You rise vertically up to 20 feet and remain suspended there, as the Levitate spell. You can end this effect as a free action.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]);
  }

}
