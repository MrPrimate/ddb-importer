import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Boreal Pendant (The Griffon's Saddlebag: Book One): cold resistance while attuned (DDB's). 8
 * charges, 1d6 + 2 back at dawn (DDB's), casting charm person, color spray (1 each), hypnotic
 * pattern (3) or ice storm (4) at save DC 15 (DDB's casts, the DC set here; fallbacks for a missing
 * spell). Spending the last charge rolls a d20 (Melt Check): on a 1 the snowflake melts, reforming
 * after a year.
 */
export default class BorealPendant extends DDBEnricherData {

  static CASTS = [
    { spell: "Charm Person", charges: 1 },
    { spell: "Color Spray", charges: 1 },
    { spell: "Hypnotic Pattern", charges: 3 },
    { spell: "Ice Storm", charges: 4 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(BorealPendant.CASTS.map((cast) => ({ ...cast, dc: 15 })));
  }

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
        duration: { value: "", units: "inst", special: "", override: true },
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
    dropCastFallbacks(this, BorealPendant.CASTS.map((cast) => cast.spell));
  }

}
