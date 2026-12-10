import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class GloriousDefense extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        roll: activityRoll({ formula: "@abilities.cha.mod", name: "Bonus to attack", visible: false }),
      },
    };
  }

}
