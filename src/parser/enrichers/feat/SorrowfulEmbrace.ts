import DDBEnricherData from "../data/DDBEnricherData";
import { chosenAbility } from "./_ChosenAbility";
import { activitySave, damagePatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "str", label: /strength/i, name: "Strength" },
  { key: "wis", label: /wisdom/i, name: "Wisdom" },
];

/**
 * Shadow Trapper's Sorrowful Embrace (DDB's action): at the start of its turn a creature you
 * Grapple makes a Wisdom save or takes 1d4 plus the modifier of the ability the feat increased in
 * Psychic damage, nothing on a success. DDB sends Strength for the DC whatever the pick, no damage
 * modifier, and the parser halves the damage on a save. Without a recorded pick there is one save
 * per ability.
 */
export default class SorrowfulEmbrace extends DDBEnricherData {

  get #chosen(): typeof ABILITIES[number] | null {
    return chosenAbility(this, ABILITIES);
  }

  #data(ability: typeof ABILITIES[number]): IDDBActivityData["data"] {
    return {
      save: activitySave({ ability: ["wis"], calculation: ability.key }),
      damage: damagePatch({
        onSave: "none",
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: `@abilities.${ability.key}.mod`, types: ["psychic"] })],
      }),
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const ability = this.#chosen ?? ABILITIES[0];
    return {
      name: this.#chosen ? "Sorrowful Embrace" : `Sorrowful Embrace (${ability.name})`,
      activationType: "special",
      activationCondition: "At the start of its turn, a creature Grappled by you",
      targetType: "creature",
      targetCount: "1",
      data: this.#data(ability),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.#chosen) return [];
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Sorrowful Embrace (${ability.name})`,
        data: this.#data(ability),
      },
    }));
  }

}
