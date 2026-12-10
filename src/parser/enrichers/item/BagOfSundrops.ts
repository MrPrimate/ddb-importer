import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Bag of Sundrops (The Griffon's Saddlebag: Book One): 1d6 + 4 sundrops (uses at their maximum, never
 * regained). A Magic action throws one at a point within 30 feet, where it bursts into a 5-foot-radius,
 * 40-foot-high cylinder of bright sunlight until the start of your next turn (Throw a Sundrop); dispel
 * magic ends it early.
 */
export default class BagOfSundrops extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw a Sundrop",
      activationType: "action",
      activationCondition: "The pillar is bright light and counts as sunlight. A dispel magic spell targeting it ends it early",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: { override: true, value: "30", units: "ft", special: "" },
        target: {
          override: true,
          prompt: true,
          affects: { type: "", count: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "cylinder", size: "5", width: "", height: "40", units: "ft" },
        },
        duration: specialDuration("Until the start of your next turn"),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
