import DDBEnricherData from "../data/DDBEnricherData";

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
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "creature", choice: false, special: "The creature grappling or swallowing you" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
