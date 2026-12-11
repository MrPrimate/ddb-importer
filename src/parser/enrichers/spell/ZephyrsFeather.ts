import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { attackPatch, bonusActivation, rangePatch } from "../data/ActivityShapes";

/**
 * Four feathers orbit the caster. Cast is the first feather's ranged spell attack (1d8 Force, +1d8
 * per slot level above 1st); each later one is the slot-free Bonus Action Feather, against a
 * creature within 120 feet. The four-feather count is tracked by hand.
 */
export default class ZephyrsFeather extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      // the spell's range is Self, but the feather flies at a creature within 120 feet
      data: { sort: 1, range: rangePatch({ units: "ft", value: "120", override: true }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Feather",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: bonusActivation("On a later turn, expend one of the remaining feathers"),
        build: {
          generateAttack: true,
          generateDamage: true,
          noeffect: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "force", scalingMode: "whole", scalingNumber: 1 })],
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "120", override: true }),
        },
        overrides: {
          data: {
            sort: 2,
            attack: attackPatch({ ability: "spellcasting", type: "ranged", classification: "spell" }),
          },
        },
      }),
    ];
  }

}
