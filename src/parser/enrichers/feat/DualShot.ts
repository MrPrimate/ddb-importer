import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow Dual Shot. DDB's action has an Action activation, but the extra attack is part of
 * the Attack action you are already taking; both attacks are then rolled with Disadvantage.
 */
export default class DualShot extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Dual Shot",
      activationType: "special",
      activationCondition: "Attack action with a bow or crossbow: one extra attack against a creature within 10 feet of the target; both have Disadvantage",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "spec", special: "Within your weapon's range" }),
      },
    };
  }

}
