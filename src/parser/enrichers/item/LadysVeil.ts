import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Lady's Veil (Heliana's Guide to Monster Hunting: Part 2): once per dawn, an action opens your
 * awareness until the end of your next turn to every corpse and undead creature within 60 feet not
 * behind total cover or protected from divination. DDB's parse placed a 60-foot area with no use limit.
 */
export default class LadysVeil extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Detect Corpses and Undead",
      activationType: "action",
      activationCondition: "Look through the veil's mesh: you know the location of each corpse and undead creature within 60 feet that isn't behind total cover or protected from divination magic",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        duration: activityDuration({ units: "round", value: "1", special: "Until the end of your next turn" }),
      },
    };
  }

}
