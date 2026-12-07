import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Rod of Ruin (Grim Hollow Campaign Guide): 3 charges regained at dusk (DDB's). When a creature you
 * can see within 60 feet damages you, a Reaction spends a charge to force a DC 15 Constitution save
 * or it gains 1 Exhaustion level (raised on its sheet: an applied effect would only show the icon,
 * not the level). With the Lich Transformation the save has Disadvantage (by hand)
 * and you gain 2d10 Temporary Hit Points when it fails (Lich's Ruin).
 */
export default class RodOfRuin extends DDBEnricherData {

  static RUIN = "Ruin";

  override get activity(): IDDBActivityData {
    return {
      name: RodOfRuin.RUIN,
      activationType: "reaction",
      activationCondition: "When a creature you can see within 60 feet of you damages you while you are holding the rod: on a failed save, raise its Exhaustion level by 1",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Lich's Ruin", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "special",
        activationCondition: "If you have the Lich Transformation, when a creature fails the Ruin save (which it makes with Disadvantage)",
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
    ];
  }

}
