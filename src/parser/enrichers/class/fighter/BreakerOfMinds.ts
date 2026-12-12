import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, damagePatch } from "../../data/ActivityShapes";

/** Blade Breaker: a bonus action and up to 3 maneuver points deal 1d6 psychic per point to a creature you are grappling. */
export default class BreakerOfMinds extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: 1,
      activationType: "bonus",
      activationCondition: "You are grappling the creature",
      addItemConsume: true,
      itemConsumeTargetName: "maneuver-points",
      itemConsumeValue: 1,
      addScalingMode: "amount",
      addScalingFormula: "1",
      data: {
        consumption: consumptionPatch({ scaling: "3" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              types: ["psychic"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

}
