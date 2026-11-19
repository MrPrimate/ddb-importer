import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Shield Wall, the "Shield Ally" DDB action: its trigger. */
export default class ShieldAlly extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "A creature you can see hits an ally adjacent to you: add your Shield's Armor Class bonus against that attack",
      targetType: "ally",
    };
  }

}
