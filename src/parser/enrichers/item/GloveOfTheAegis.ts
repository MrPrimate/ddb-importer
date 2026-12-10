import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Glove of the Aegis (The Griffon's Saddlebag: Book One): 5 charges, 1d3 + 2 back at dawn (DDB's).
 * When a creature you can see hits you with an attack roll, a Reaction spends any number of charges
 * for +2 AC per charge against that attack (Aegis, consumption scaling a charge at a time up to the
 * charges left). It can't be used while you wield a Shield.
 */
export default class GloveOfTheAegis extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Aegis",
      activationType: "reaction",
      activationCondition: "A creature you can see hits you with an attack roll and you aren't wielding a Shield: +2 AC against the attack for each charge spent, possibly turning it into a miss",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: instantDuration() } as Partial<I5eActivity>,
    };
  }

}
