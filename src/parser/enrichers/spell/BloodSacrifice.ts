import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch, descriptionPatch } from "../data/ActivityShapes";

/**
 * The cast deals 1d6 Necrotic to the caster (it can't be reduced or prevented) and starts the
 * one-minute empowerment. While it lasts, one target of each damaging spell takes an extra 1d6 of
 * the spell's damage type: the slot-free Extra Damage, typed at the roll. Both grow by 1d6 per slot
 * level above 2nd, read from the slot picked at use.
 */
export default class BloodSacrifice extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: SELF_TARGET,
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
        description: descriptionPatch({ chatFlavor: "This damage can't be reduced or prevented in any way." }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Extra Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "You cast a spell that deals damage: one target of it, of the spell's damage type",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: DDBEnricherData.allDamageTypes(), scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: {
          data: {
            sort: 2,
            // the extra dice join a spell's damage, so they double when its attack is a Critical Hit
            damage: damagePatch({ critical: true }),
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blood Sacrifice",
        activityMatch: "Cast",
        options: {
          description: "When you cast a spell that deals damage, one target of it (your choice) takes an extra 1d6 damage of the spell's damage type (1d6 more per slot level above 2nd).",
        },
      },
    ];
  }

}
