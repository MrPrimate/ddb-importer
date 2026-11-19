import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Sangromantic Initiate, the "Sanguine Potency" DDB action: a pool of two d12s spent in
 * place of Hit Point Dice on sangromancy spells. DDB's die has no count, which the parser turns into
 * a broken "(+ 12)" roll, so the roll is a single d12 per use.
 */
export default class SanguinePotency extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You cast a sangromancy spell: spend a d12 instead of a Hit Point Die",
      data: {
        roll: {
          formula: "1d12",
          name: "Sanguine Potency",
          prompt: false,
          visible: true,
        },
      },
    };
  }

}
