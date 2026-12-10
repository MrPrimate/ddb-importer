import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Slimeforged Blade (Humblewood Tales): DDB's +2. A 20 on the attack roll paralyzes the target until
 * the end of its next turn: an activity of its own, as Midi-QOL applies an attack's effects on any hit.
 */
export default class SlimeforgedBlade extends DDBEnricherData {

  static PARALYZE = "Natural 20: Paralyze";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(SlimeforgedBlade.PARALYZE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "You roll a 20 on an attack roll against a creature with the weapon",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: specialDuration("Until the end of the target's next turn") },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Slimeforged Blade: Paralyzed",
        activityMatch: SlimeforgedBlade.PARALYZE,
        statuses: ["Paralyzed"],
        options: { transfer: false, expiry: "targetEnd", description: "Paralyzed until the end of your next turn." },
      },
    ];
  }

}
