import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityActivation, activityDuration, activityRange, usesPatch } from "../data/ActivityShapes";

/**
 * Breakfast in a Bottle (Obojima: Tales from the Tall Grass): the brewer rolls a d4 for its servings,
 * kept at the most, four (set fewer by hand). A serving takes 1 minute to eat, satiates the eater
 * for the day and lowers their Exhaustion by 1, once per Long Rest for each creature; the food
 * spoils after 24 hours. Eating it yourself while Exhausted is its own activity, spending a serving
 * and an Exhaustion level together, as dnd5e refuses an Exhaustion cost at level 0; Eat a Serving
 * covers the rest (no Exhaustion, or another eater, whose level is lowered by hand).
 */
export default class BreakfastInABottle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Eat a Serving",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "One creature eats a serving: satiated for the day and Exhaustion lowered by 1 (by hand for another eater; use Eat a Serving: Exhausted for yourself), once per Long Rest for each creature. The food spoils 24 hours after it is poured",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "day", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Eat a Serving: Exhausted", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        targetType: "self",
        rangeSelf: true,
        // a positive attribute cost subtracts, lowering the level by 1
        additionalConsumptionTargets: [{ type: "attribute", target: "attributes.exhaustion", value: "1", scaling: { mode: "", formula: "" } }],
        data: { duration: activityDuration({ units: "day", value: "1" }) },
      }, {
        activationOverride: activityActivation({
          type: "minute",
          value: 1,
          condition: "You eat a serving with at least 1 Exhaustion level and haven't benefited since your last Long Rest: satiated for the day",
        }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: usesPatch({ max: "4", recovery: [] }) } } };
  }

}
