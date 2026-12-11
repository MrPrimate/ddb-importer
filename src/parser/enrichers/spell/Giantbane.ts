import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The cast is a self utility (DDB made the extra damage the cast): the caster has Advantage on
 * attacks against Large or larger creatures and each such hit deals an extra 2d6 Force. AC5e reads
 * the target's size, so with it both apply on their own; otherwise the advantage is a reminder and
 * the damage is the slot-free Extra Force Damage.
 */
export default class Giantbane extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1, target: SELF_TARGET, range: SELF_RANGE },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Extra Force Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Your attack hits a Large or larger creature",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "force", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Giantbane",
        activityMatch: "Cast",
        options: {
          description: "You have Advantage on attack rolls against Large or larger creatures, and your attacks deal an extra 2d6 Force damage to them. With Automated Conditions both apply on their own; do not also roll Extra Force Damage.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`['lg', 'huge', 'grg'].includes(opponentActor.traits.size)`, 20, "flags.automated-conditions-5e.attack.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(`bonus=2d6[force]; hasAttack && ['lg', 'huge', 'grg'].includes(opponentActor.traits.size)`, 20, "flags.automated-conditions-5e.damage.bonus"),
        ],
      },
    ];
  }

}
