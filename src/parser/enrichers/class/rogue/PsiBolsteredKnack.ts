import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class PsiBolsteredKnack extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        roll: activityRoll({ formula: `@scale.${this.subclassIdentifier("Soulknife")}.die.die`, name: "Roll Additional Bonus", visible: false }),
      },
    };
  }

}
