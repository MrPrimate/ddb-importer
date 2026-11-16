import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron Rod Expert, the "Rough and Tumble" DDB action: a Bonus Action melee attack
 * with the Rod, which counts as a Club.
 */
export default class RodExpertRoughAndTumble extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Rough and Tumble",
      activationType: "bonus",
      activationCondition: "You make a ranged spell attack using a Rod as a Spellcasting Focus",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: { value: 5, units: "ft", override: true },
        attack: {
          ability: "str",
          type: {
            value: "melee",
            classification: "weapon",
          },
        },
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", type: "bludgeoning" }),
          ],
        },
      },
    };
  }

}
