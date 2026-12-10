import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Relentless Bulwark (The Griffon's Saddlebag: Book One): 6 charges, 1d4 + 2 back at dawn, and a charge
 * casts shield of faith (DDB's). When you fail a Constitution save to keep Concentration on that spell,
 * a Reaction and another charge turn it into a success while you hold the shield (Unbroken Faith, DDB's
 * reaction utility given its charge).
 */
export default class RelentlessBulwark extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Unbroken Faith",
      activationType: "reaction",
      activationCondition: "You fail a Constitution saving throw to maintain Concentration on the shield of faith spell while holding the shield: you succeed instead",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
