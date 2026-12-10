import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Boreal Pendant (The Griffon's Saddlebag: Book One): cold resistance while attuned (DDB's). 8
 * charges, 1d6 + 2 back at dawn (DDB's), casting charm person, color spray (1 each), hypnotic
 * pattern (3) or ice storm (4) at save DC 15 (DDB's casts, the DC set here).
 * Spending the last charge rolls a d20 (Melt Check): on a 1 the snowflake melts, reforming
 * after a year.
 */
export default class BorealPendant extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Melt Check",
      activationType: "special",
      activationCondition: "When you expend the pendant's last charge: on a 1 the snowflake melts into a puddle of water, reforming around its golden brackets after 1 year",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d20", name: "Melt Check" },
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Charm Person": { dc: 15 },
      "Color Spray": { dc: 15 },
      "Hypnotic Pattern": { dc: 15 },
      "Ice Storm": { dc: 15 },
    });
  }
}
