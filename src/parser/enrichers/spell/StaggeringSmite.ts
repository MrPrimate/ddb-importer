import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Staggering Smite: the 4d6 psychic damage is unconditional on the hit; the Wisdom save only decides the Stunned condition. DDB folds the damage into the save roll.
 */
export default class StaggeringSmite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Stun Save",
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Smite Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: {
          type: "special",
          value: null,
          condition: "When you hit a creature with a melee attack roll",
        },
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
        }),
        build: {
          generateDamage: true,
          generateRange: true,
          noeffect: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 4,
              denomination: 6,
              types: ["psychic"],
            }),
          ],
        },
      }),
    ];
  }

}
