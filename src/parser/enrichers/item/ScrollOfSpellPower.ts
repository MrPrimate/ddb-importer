import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Scroll of Spell Power (Monsters of Drakkenheim): when you roll damage for a spell of level 1 or
 * higher, expend the scroll to reroll up to the spell's level in damage dice and use the new rolls.
 * A special utility that spends the scroll; picking and rerolling the dice is by hand.
 */
export default class ScrollOfSpellPower extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Empower Spell Damage",
      addItemConsume: true,
      activationType: "special",
      activationCondition: "When you roll damage for a spell of level 1 or higher: reroll up to that many of the damage dice (the spell's level) and use the new rolls",
      overrideActivation: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

}
