import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Overmatter Totem (Where Evil Lives): the parsed action detaches an ear, eye or hand, which hovers
 * on its own; the parse gave it a 5-foot area. The part's statistics and actions are in the condition.
 */
export default class OvermatterTotem extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Detach a Body Part",
      activationType: "action",
      activationCondition: "While holding the totem: detach one ear, eye or hand (AC 10, hit points half your maximum, hovering flying speed half your greatest speed), which acts on your turn at your telepathic command; within 5 feet of you it can use an action to reattach, and at 0 hit points or more than 60 feet away it falls lifeless and takes 1 hour to reattach",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until reattached"),
      },
    };
  }

}
