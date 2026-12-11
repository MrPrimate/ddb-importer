import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch } from "../data/ActivityShapes";

export default class AcidVial extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      addItemConsume: true,
      targetType: "creature",
      data: {
        attack: attackPatch({ ability: "dex", type: "ranged", classification: "weapon" }),
      },
    };
  }

}
