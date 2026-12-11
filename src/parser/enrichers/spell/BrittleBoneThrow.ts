import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Cast is the ranged spell attack for 1d8 Piercing. DDB rolled the redirected shard's 1d4 with it:
 * after a miss, Redirected Shard is the second ranged spell attack against another creature within
 * 15 feet of the first, 1d4 Piercing. Both gain a die at character levels 5, 11 and 17.
 */
export default class BrittleBoneThrow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "piercing", scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Redirected Shard",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The attack misses: another creature within 15 feet of the original target",
        }),
        build: {
          generateAttack: true,
          generateDamage: true,
          noeffect: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
          // measured from the original target, not the caster, so the cast's 60 feet would reject a legal target
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "Within 15 feet of the original target", override: true }),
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
