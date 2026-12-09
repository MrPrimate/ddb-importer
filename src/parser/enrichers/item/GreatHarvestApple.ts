import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, usedUpItemUses } from "./_ItemActivities";

/**
 * Great Harvest Apple: one apple, eaten as one meal shared by up to ten creatures, so it is a food
 * consumable with one use. DDB's parsed healing stands as Eat, which applies the 24 hour Acid
 * resistance (DDB's modifier is a resistance while carried); the temporary hit points, one per other
 * creature sharing the meal, are left to the description.
 */
export default class GreatHarvestApple extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return consumableStub("food");
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Eat",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "Spend at least 10 minutes eating part of the apple; up to ten creatures can share it in one meal",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
    };
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "1");
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Great Harvest Apple: Acid Resistance",
        activityMatch: "Eat",
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "Resistance to Acid damage for 24 hours. A creature can benefit from a great harvest apple only once every 24 hours.",
        },
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("acid")],
      },
    ];
  }

}
