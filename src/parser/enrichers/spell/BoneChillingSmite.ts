import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { damagePatch } from "../data/ActivityShapes";

/**
 * The extra necrotic damage is part of the hit, so it is never halved and can crit; the
 * Constitution save only decides the Exhaustion level. The cast stays the save activity so the
 * Exhaustion rides on the activity that holds the slot, its upcast dice and the concentration. The
 * Exhausted target repeats the save at the end of each of its turns, the slot-free Repeat Save.
 */
export default class BoneChillingSmite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      allowCritical: true,
      data: {
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("con", "At the end of each of the Exhausted target's turns: a success removes all Exhaustion from the spell, a failure adds one more level by hand"),
    ];
  }

}
