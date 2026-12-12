import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, rangePatch } from "../data/ActivityShapes";

export default class SupremeDisciplineOblivion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "reaction",
      activationCondition: "When a creature you can see within 10 feet of you misses an attack roll",
      addItemConsume: true,
      itemConsumeTargetName: "feat:blood-potency",
      data: {
        range: rangePatch({ units: "ft", value: "10" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "bludgeoning" }),
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "cold" }),
          ],
        }),
      },
    };
  }

}
