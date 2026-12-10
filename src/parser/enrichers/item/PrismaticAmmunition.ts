import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Prismatic Ammunition (Northlands Worldbook), the root and each "Prismatic <ammunition>" record: a
 * creature outside its home plane that you hit with a ranged attack using it is banished to its home
 * plane for 1 round. DDB's action utility becomes that trigger.
 */
export default class PrismaticAmmunition extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bifrost Banishment",
      activationType: "special",
      activationCondition: "You hit a creature that is outside its home plane with a ranged attack using this ammunition: it is banished to its home plane for 1 round",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      rangeType: "spec",
      rangeSpecial: "The creature hit",
      overrideRange: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: { duration: activityDuration({ units: "round", value: "1" }) },
    };
  }

}
