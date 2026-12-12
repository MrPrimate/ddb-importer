import DDBEnricherData from "../data/DDBEnricherData";
import { activityConsumption, hitDiceTarget, rollPatch } from "../data/ActivityShapes";

export default class FueledSpellfire extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      targetType: "enemy",
      data: {
        roll: rollPatch({
          name: "Roll Largest Hit Dice",
          // the dice actually spent, which a "largest" spend takes from a smaller die once
          // the largest run out
          formula: "@consumed.hd",
        }),
        consumption: activityConsumption({
          targets: [hitDiceTarget("largest", "1", { scalingMode: "amount" })],
          scaling: "2",
        }),
      },
    };
  }
}
