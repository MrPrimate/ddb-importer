import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The Warlord Class (KibblesTasty). Held by an attuned Warlord who starts their turn with no
 * Leadership Dice, it restores 1d4 of them (a negative spend on the Leadership Dice pool).
 */
export default class EverlastingBanner extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Regain Leadership Dice",
      activationType: "special",
      activationCondition: "You start your turn without any Leadership Dice",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      additionalConsumptionTargets: [
        {
          type: "itemUses",
          target: "leadership-dice",
          value: "-1d4",
          scaling: { mode: "", formula: "" },
        },
      ],
    };
  }

}
