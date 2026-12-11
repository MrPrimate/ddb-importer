import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget } from "../data/ActivityShapes";

/**
 * The save and damage are DDB's. DDB put the Prone on the target; it is the caster who falls prone
 * after bursting out of a creature that swallowed them, so the save applies nothing.
 */
export default class KrailsRupture extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      noeffect: true,
      activationType: "reaction",
      activationCondition: "When a creature grapples or swallows you; you break free through it (falling prone within 10 feet if swallowed)",
      overrideActivation: true,
      data: {
        target: activityTarget({
          type: "creature",
          count: "1",
          special: "The creature grappling or swallowing you",
          prompt: false,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
