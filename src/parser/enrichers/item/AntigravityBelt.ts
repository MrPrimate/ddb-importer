import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Antigravity Belt (Quests from the Infinite Staircase): a full energy cell gives 10 charges (DDB had
 * 1), kept spent across a re-import; a new cell is installed by hand. As a bonus action spend any
 * number of charges to float for 1 minute per charge, rising or descending 20 feet then and as a bonus
 * action while it lasts; you fall if still floating when it ends. A bonus action ends it early.
 */
export default class AntigravityBelt extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Activate the Belt",
      activationType: "bonus",
      activationCondition: "Float for 1 minute per charge spent; rise or descend up to 20 feet now and as a bonus action while active, and move horizontally only by pushing along a surface at half speed",
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.max - @item.uses.spent",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("1 minute per charge spent"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Rise or Descend", {
        activationType: "bonus",
        condition: "While the belt is active: rise or descend up to 20 feet, or deactivate it early (no charges return)",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
