import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * Only a failed Dexterity save takes the 5d8 Fire damage (DDB halved it on a success), 1d8 more per
 * slot level above 6th. Touching the melted object while the spell lasts deals the same again
 * (Touch Damage). Advantage on the save against a magical object is by hand.
 */
export default class MeltingCurse extends DDBEnricherData {

  static damageParts(): I5eDamagePart[] {
    return [DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, type: "fire", scalingMode: "whole", scalingNumber: 1 })];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        damage: damagePatch({ onSave: "none", parts: MeltingCurse.damageParts() }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Touch Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature tries to retrieve or touch the melted object while the spell lasts",
        }),
        build: { noeffect: true, generateDamage: true, damageParts: MeltingCurse.damageParts() },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
