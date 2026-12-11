import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The cast is a self utility: +1 AC for the duration. A creature that hits the caster with a melee
 * attack takes the slot-free Hot Icing, 1d4 fire (+1d4 per slot level above 1st), at most once per
 * turn (DDB made the damage the cast).
 */
export default class PeppermintPlate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: SELF_TARGET,
        range: SELF_RANGE,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Hot Icing",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature hits you with a melee attack, no more than once per turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "fire", scalingMode: "whole", scalingNumber: 1 }),
          ],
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
        name: "Peppermint Plate",
        activityMatch: "Cast",
        options: {
          description: "You have a +1 bonus to AC. A creature that hits you with a melee attack takes fire damage, no more than once per turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
