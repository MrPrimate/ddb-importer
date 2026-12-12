// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class ForceBlade extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      data: {
        attack: attackPatch({ criticalThreshold: 18 }),
        damage: damagePatch({
          criticalBonus: "8d12",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 4,
              denomination: 12,
              types: ["force"],
            }),
          ],
        }),
      },
    };
  }
}
