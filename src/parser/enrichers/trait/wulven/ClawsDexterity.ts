import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch } from "../../data/ActivityShapes";

export default class ClawsDexterity extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        attack: attackPatch({ ability: "dex" }),
      },
    };
  }

}
