import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class BadMedicineBonusDamage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "Bad Medicine deals Acid damage to a creature",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "acid" }),
          ],
        }),
      },
    };
  }

}
