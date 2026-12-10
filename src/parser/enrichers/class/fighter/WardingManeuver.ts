import DDBEnricherData from "../../data/DDBEnricherData";
import { rollPatch } from "../../data/ActivityShapes";

export default class WardingManeuver extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Warding Maneuver",
      activationType: "reaction",
      addItemConsume: true,
      data: {
        roll: rollPatch({ formula: "1d8", name: "AC Bonus Roll" }),
      },

    };
  }

}
