import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Clockwork Healerbee (The Griffon's Saddlebag: Book One): 8 charges, 1d6 + 2 back at dawn (DDB's). While
 * the bee is in your space, a bonus action and up to 3 charges send it to heal a creature you can see
 * within 20 feet 1d6 per charge (Healing Sting, consumption scaling to 3 charges). The bee is an object
 * (AC 15, 10 HP) that mending heals 2d6 and that is out for 24 hours at 0 HP (by hand).
 */
export default class ClockworkHealerbee extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Healing Sting",
      activationType: "bonus",
      activationCondition: "While the bee is within your space, use its command word and spend up to 3 charges: 1d6 per charge",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["healing"], scalingMode: "whole", scalingNumber: 1 }),
      },
    };
  }

}
