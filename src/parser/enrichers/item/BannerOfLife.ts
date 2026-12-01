import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The Warlord Class (KibblesTasty). Held by an attuned Warlord, a Bonus Action spends a charge and
 * Leadership Dice (up to the per-turn limit) to heal a creature within 60 feet by 10 plus one roll
 * of the Leadership Die per die spent. The 4 charges (1d4 back at dawn) are DDB's item uses.
 */
export default class BannerOfLife extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 60,
      addItemConsume: true,
      additionalConsumptionTargets: [
        {
          type: "itemUses",
          target: "leadership-dice",
          value: "1",
          scaling: { mode: "amount", formula: "" },
        },
      ],
      addConsumptionScalingMax: "@scale.warlord.leadership-limit",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "10 + (@scaling)d@scale.warlord.leadership-dice.faces",
          types: ["healing"],
        }),
      },
    };
  }

}
