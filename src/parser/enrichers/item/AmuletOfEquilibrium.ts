import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Amulet of Equilibrium (The Griffon's Saddlebag: Book One): a spellcasting focus with 4 charges, 2
 * back at dawn (DDB's). Dealing cold, fire or lightning damage to only one creature lets you spend
 * charges to reroll that many damage dice (Reroll Damage, consumption scaling a charge a die); taking
 * such damage from an enemy restores a charge (by hand).
 */
export default class AmuletOfEquilibrium extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Reroll Damage",
      activationType: "special",
      activationCondition: "When you deal Cold, Fire or Lightning damage to only one creature while wearing the amulet: reroll one damage die per charge spent and use the new rolls. Whenever you take Cold, Fire or Lightning damage from an enemy, the amulet regains 1 charge",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
      targetType: "self",
      rangeSelf: true,
    };
  }

}
