import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class EyeForWeakness extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bonus Damage",
      targetType: "creature",
      activationType: "special",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 3,
              denomination: 6,
              types: DDBEnricherData.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

}
