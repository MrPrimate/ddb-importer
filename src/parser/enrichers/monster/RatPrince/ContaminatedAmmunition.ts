import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Contaminated Ammunition: the 1d6 is extra damage on every hit, not a failed save's damage, so the
 * save deals it whatever the result. The contamination level on a failure is by hand.
 */
export default class ContaminatedAmmunition extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

}
