import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** One target, plus one for every two slot levels above 1st. */
const TARGETS = "1 + floor((@item.level - 1) / 2)";

/**
 * Two ways to cast, each spending the slot: Searing Flames is the ranged attack for 2d8 Fire
 * (DDB's cast) and Healing Flames heals 2d6 (DDB made it a second activity that spent no slot).
 * From a 3rd-level slot each picks more targets; choosing a different option per target means
 * rolling the other one for those targets without its slot, by hand.
 */
export default class LivingFlame extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Searing Flames",
      data: {
        sort: 1,
        target: targetPatch({ type: "creature", count: TARGETS, choice: false, special: "", override: true }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Healing Flames", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "healing", scalingMode: "none", scalingNumber: null }),
          generateTarget: true,
          targetOverride: targetPatch({ type: "creature", count: TARGETS, choice: false, special: "", override: true }),
        },
        overrides: { data: { sort: 2 } },
      },
    ];
  }

}
