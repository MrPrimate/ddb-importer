import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Breath of Beleth (Grim Hollow), an inhaled poison: a creature breathing in the open container's
 * space makes a DC 15 Constitution save or is Poisoned for 1 minute, and while Poisoned this way it
 * is Frightened and Hostile to all it can see. One effect carries both conditions (DDB's carried the
 * Frightened status under a Poisoned name).
 */
export default class BreathOfBelethPoison extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Inhaled",
      activationCondition: "A creature that breathes in the same space as the open container",
      data: {
        range: { value: null, units: "spec", special: "The open container's space", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "In the container's space" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Breath of Beleth",
      statuses: ["Poisoned", "Frightened"],
      activityMatch: "Inhaled",
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "You are &Reference[Poisoned] and &Reference[Frightened], and Hostile to all creatures you can see. When a creature moves within 5 feet of you, you must use the Dash action on your turn to move away, or the Attack action against it if you can't.",
      },
    }];
  }

}
