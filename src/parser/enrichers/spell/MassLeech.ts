import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cast is DDB's Constitution save against each creature of the caster's choice within 20 feet
 * (an emanation around the caster). The caster regains half the necrotic damage dealt to Small or
 * larger creatures: the slot-free Leech heal is 0 plus the amount, typed in the roll's
 * situational bonus.
 */
export default class MassLeech extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          choice: true,
          special: "",
          template: templatePatch({ type: "radius", size: "20", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Leech",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Half the total necrotic damage dealt to Small or larger creatures: enter it as the situational bonus",
        }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
