import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Club of Unconsciousness (The Pugilist Class; the Greatclub by NAME_HINTS): DDB's +1. A Critical Hit
 * calls for DDB's DC 15 Constitution save: on a failure the target forgets the past minute and is
 * Unconscious for 1 minute, ending early if it takes damage (midi-qol with DAE) or is woken by a
 * creature within 5 feet using an action. DDB's parse offered the save on any use.
 */
export default class ClubOfUnconsciousness extends DDBEnricherData {

  static KNOCKOUT = "Critical Hit: Knockout";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(ClubOfUnconsciousness.KNOCKOUT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You score a Critical Hit with the weapon",
        save: { ability: ["con"], formula: "15", calculation: "" },
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Club of Unconsciousness: Unconscious",
        activityMatch: ClubOfUnconsciousness.KNOCKOUT,
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You forget everything you saw and heard in the past minute. The condition ends early if you take damage or someone within 5 feet of you uses an action to wake you.",
        },
      },
    ];
  }

}
