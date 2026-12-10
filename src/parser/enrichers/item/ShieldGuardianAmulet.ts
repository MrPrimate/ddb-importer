import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Shield Guardian Amulet (Icewind Dale: Rime of the Frostmaiden): the attuned wearer knows the
 * distance and direction of its shield guardian, and as an action can try to reactivate it with a
 * DC 20 Intelligence (Arcana) check while the two are within 10 feet. The guardian's protection (its
 * Bound damage transfer and its Shield reaction) is on the creature's own stat block.
 */
export default class ShieldGuardianAmulet extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Reactivate Guardian",
      type: "check",
      activationType: "action",
      activationCondition: "The amulet and the shield guardian are within 10 feet of each other",
      noConsumeTargets: true,
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        check: { ability: "int", associated: ["arc"], dc: { calculation: "", formula: "20" } },
        duration: instantDuration(),
      },
    };
  }

}
