import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Einherjar's Drinking Horn (Northlands Worldbook), 6 charges (1d6 at dawn). Drink (1 charge): a
 * draught of mead that nourishes a creature for a day. Feast (6 charges): the same, and it removes 1
 * Exhaustion level from the drinker, no more than two days in a row (Remove Exhaustion, which lowers
 * the user's own level; for another drinker lower it by hand).
 */
export default class EinherjarsDrinkingHorn extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationType: "action",
      activationCondition: "Put the horn to your lips: the mead sustains the drinker for a day",
      overrideActivation: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Feast", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "6",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }, {
        activationOverride: { type: "action", value: 1, condition: "Drink deeply: the mead sustains the drinker for a day and removes 1 Exhaustion level (Remove Exhaustion). A creature can't benefit from this reduction more than two days in a row" },
      }),
      // apart from Feast, as dnd5e refuses an Exhaustion cost at level 0 and the drinker may not be you
      itemActivity("Remove Exhaustion", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        // a positive attribute cost subtracts, lowering the level by 1
        additionalConsumptionTargets: [{ type: "attribute", target: "attributes.exhaustion", value: "1", scaling: { mode: "", formula: "" } }],
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }, {
        activationOverride: { type: "special", value: null, condition: "You drank from the Feast and have at least 1 Exhaustion level; for another drinker, lower their Exhaustion by hand" },
      }),
    ];
  }

}
