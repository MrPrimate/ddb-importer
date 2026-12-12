import DDBEnricherData from "../data/DDBEnricherData";
import { chosenAbility } from "./_ChosenAbility";
import { activitySave, damagePatch, durationPatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "str", label: /strength/i, name: "Strength" },
  { key: "dex", label: /dexterity/i, name: "Dexterity" },
];

/**
 * Shifting Combatant's Domino Strike (DDB's action): a Push that drives the target into a Large or
 * smaller creature makes both creatures make a Dexterity save (DC from the ability the feat
 * increased) or take 1d10 Bludgeoning, nothing on a success. DDB sends a Constitution save and a
 * Strength DC whatever the pick, and the parser halves the damage on a save. Without a recorded
 * pick there is one save per ability.
 */
export default class DominoStrike extends DDBEnricherData {

  get #chosen(): typeof ABILITIES[number] | null {
    return chosenAbility(this, ABILITIES);
  }

  #data(ability: typeof ABILITIES[number]): IDDBActivityData["data"] {
    return {
      save: activitySave({ ability: ["dex"], calculation: ability.key }),
      damage: damagePatch({
        onSave: "none",
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["bludgeoning"] })],
      }),
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const ability = this.#chosen ?? ABILITIES[0];
    return {
      name: this.#chosen ? "Domino Strike" : `Domino Strike (${ability.name})`,
      activationType: "special",
      activationCondition: "You Push a creature you hit into a space occupied by a Large or smaller creature",
      targetType: "creature",
      targetCount: "2",
      data: {
        ...this.#data(ability),
        duration: durationPatch({ units: "inst", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.#chosen) return [];
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Domino Strike (${ability.name})`,
        data: this.#data(ability),
      },
    }));
  }

}
