import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The reaction restores the creature to 1 Hit Point (a heal of 1 from 0) and costs the caster half
 * their current Hit Points, the slot-free Sacrifice, read from the caster's own Hit Points as the
 * spell's roll data is. Applied damage spends Temporary Hit Points first, so with any the loss is
 * taken from Hit Points by hand, as its condition says.
 */
export default class NobleSacrifice extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature dropping to 0 Hit Points",
          override: true,
        }),
        healing: DDBEnricherData.basicDamagePart({ customFormula: "1", type: "healing", scalingMode: "none", scalingNumber: null }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Sacrifice",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "When the creature is restored, you lose half your current Hit Points; with Temporary Hit Points, take it from your Hit Points by hand",
        }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "floor(@attributes.hp.value / 2)", types: [], scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
