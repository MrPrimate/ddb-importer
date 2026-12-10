import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Tremor Spike (The Griffon's Saddlebag: Book Two): standing the rod on its legs, or collapsing it,
 * takes an action (Stand or Collapse); standing, it is fastened to the ground, and a creature's
 * action and a DC 20 Strength check push it over (Push Over), collapsing it. A bonus action starts or
 * stops its drumming (Activate the Spike, in place of DDB's 300-foot area): shockwaves audible to 300
 * feet (1,200 feet with tremorsense) halve tremorsense within 300 feet and blind it within 30 feet.
 */
export default class TremorSpike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Activate the Spike",
      activationType: "bonus",
      activationCondition: "The rod is standing: press its button to start it, or again to stop it. A creature's tremorsense range is halved within 300 feet of the active rod, and it can't perceive anything within 30 feet of the rod with tremorsense",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you press the button again or the rod stops standing"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Stand or Collapse", {
        activationType: "action",
        condition: "Unfold the legs to stand the rod upright, magically fastened to the ground, or fold them to collapse it",
      }),
      itemCheck("Push Over", {
        ability: "str",
        dc: "20",
        condition: "A creature tries to push over the standing rod: on a success it collapses and deactivates",
      }),
    ];
  }

}
