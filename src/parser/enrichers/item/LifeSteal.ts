import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Life-Steal (Obojima: Tales from the Tall Grass): as an action you uncork it at a creature within 10
 * feet, which takes 3d6 Necrotic damage, and the potion becomes a healing elixir: whoever drinks it
 * regains Hit Points equal to that damage. Two uses, one per step: Uncork deals the damage and Drink
 * Elixir heals the amount entered as its situational bonus, spending the potion (the parse spent it
 * on the damage, with a touch range). The spent count is the dose's state (0 sealed, 1 uncorked), and
 * each step costs more than the two uses hold in the wrong state, so dnd5e refuses a second Uncork or
 * a Drink before it. The last use deletes the dose and resets the count for the next in a stack.
 */
export default class LifeSteal extends DDBEnricherData {

  /** One use while sealed, more than the pool holds once uncorked. */
  static UNCORK_COST = "1 + 99 * min(1, @item.uses.spent)";

  /** One use once uncorked, more than the pool holds while sealed. */
  static DRINK_COST = "1 + 99 * (1 - min(1, @item.uses.spent))";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      name: "Uncork",
      activationType: "action",
      activationCondition: "A sealed dose: point it at the creature; it becomes a healing elixir (Drink Elixir). An uncorked dose can't be uncorked again. With several in a stack, split one bottle off first: a split copies the uncorked state to every bottle",
      overrideActivation: true,
      rangeType: "ft",
      rangeValue: 10,
      overrideRange: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: LifeSteal.UNCORK_COST,
      data: {
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] })] },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Drink Elixir", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "bonus",
        activationCondition: "Only after Uncork: enter the Necrotic damage it dealt as the situational bonus",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: LifeSteal.DRINK_COST,
        rangeType: "touch",
        overrideRange: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }, { generateHealing: true }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: { max: "2", spent: 0, recovery: [], autoDestroy: true },
    };
  }

}
