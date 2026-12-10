import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Sleep Grenade (Quests from the Infinite Staircase): thrown up to 60 feet as an action (as the
 * book's other grenades), its mist fills a 20-foot-radius sphere: a DC 15 Constitution save or
 * Unconscious for 1 hour, ending early if the creature takes damage or is shaken awake as an action.
 * A placed sphere, spending one from the stack; with DAE and midi the effect ends when the creature
 * takes damage.
 */
export default class SleepGrenade extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      primaryOnly: true,
      addItemConsume: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
        },
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Sleep Grenade: Unconscious",
      statuses: ["Unconscious"],
      daeSpecialDurations: ["isDamaged"],
      options: { transfer: false, durationSeconds: 3600, description: "Unconscious for 1 hour; it ends if you take damage or another creature uses an action to shake you awake." },
    }];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
