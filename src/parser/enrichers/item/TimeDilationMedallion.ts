import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Time Dilation Medallion (Monsters of Drakkenheim): 3 charges (DDB's), crumbling to dust when the
 * last is spent. A charge gives an extra action on your turn, and each time you can roll 1d6: on a 1
 * the medallion casts Maze on you at the end of your turn (by hand), and on a 6 it regains 1d3
 * charges, a second activity spending -1d3.
 */
export default class TimeDilationMedallion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Dilate Time",
      activationType: "special",
      activationCondition: "On your turn: take an extra action, then you can roll 1d6. On a 1, at the end of your turn the medallion casts Maze on you; on a 6, use Regain Charges. The medallion crumbles when its last charge is spent",
      overrideActivation: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d6", name: "Unstuck in Time" },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Regain Charges", {
        condition: "You roll a 6 on the medallion's d6: it regains 1d3 charges",
        charges: "-1d3",
      }),
    ];
  }

}
