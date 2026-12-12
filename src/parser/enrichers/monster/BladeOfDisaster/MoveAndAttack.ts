// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class MoveAndAttack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      data: {
        attack: attackPatch({ criticalThreshold: 18 }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 10,
              denomination: 6,
              types: ["force"],
            }),
          ],
        }),
      },
    };
  }
}
