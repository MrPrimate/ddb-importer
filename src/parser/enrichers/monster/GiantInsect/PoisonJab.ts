import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class PoisonJab extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              type: "piercing",
            }),
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 4,
              type: "poison",
            }),
          ],
        }),
      },
    };
  }

}
