import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class ExplosiveFury extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 3,
              denomination: 10,
              types: ["acid", "cold", "fire", "lightning", "poison"],
            }),
          ],
        }),
      },
    };
  }

}
