import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The bone plates deal the willing target 1 Piercing (the cast; DDB rolled the retaliation twice
 * instead) and mark it. The first time each turn a melee attack roll hits it, the attacker takes
 * the slot-free Spiked Retaliation, 2d4 Piercing (+1d4 per slot level above 1st). Dropping
 * concentration from a 5th-level slot is text.
 */
export default class FracturedShell extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ customFormula: "1", type: "piercing", scalingMode: "none", scalingNumber: null }),
      ],
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Spiked Retaliation",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The first time each turn the target is hit with a melee attack roll: the attacker",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fractured Shell: Bone Plates",
        activityMatch: "Cast",
        options: {
          description: "Spiked bone plates pierce through your skin. The first time each turn you are hit with a melee attack roll, the attacker takes Piercing damage.",
        },
      },
    ];
  }

}
