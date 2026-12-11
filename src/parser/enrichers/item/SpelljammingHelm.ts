import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Spelljamming Helm (Spelljammer: Adventures in Space): attuned and sitting in it, while you
 * concentrate as on a spell you move and steer the ship at its speed (100 million miles in 24 hours in
 * space with no 1-ton object within a mile) and see and hear anywhere aboard. Transfer Attunement: an
 * action touching a willing spellcaster. The parse read the 24 hours as the activity's duration.
 */
export default class SpelljammingHelm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pilot the Ship",
      activationType: "special",
      activationCondition: "Attuned and sitting in the helm: move and steer the ship at its speed, and see and hear anywhere aboard",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "spec", special: "While you concentrate", concentration: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Transfer Attunement", {
        activationType: "action",
        condition: "Touch a willing spellcaster: it attunes to the helm immediately and your attunement ends",
        targetCreature: true,
        range: activityRange({ units: "touch", value: "" }),
      }),
    ];
  }

}
