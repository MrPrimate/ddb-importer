import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Partridge Armor (One-Shot Wonders: Holiday Adventure Pack), every armor record: +1 AC (DDB's).
 * Twice per day, as a Reaction when an enemy moves within 5 feet of you, you fly up to 10 feet away
 * without provoking Opportunity Attacks: DDB's Reaction had no uses.
 */
export default class PartridgeArmor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Flurry of Feathers",
      activationType: "reaction",
      activationCondition: "When an enemy moves within 5 feet of you: fly up to 10 feet away from it without provoking Opportunity Attacks",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "day", type: "recoverAll" }]);
  }

}
