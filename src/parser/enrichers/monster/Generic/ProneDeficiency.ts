import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { activityRoll, specialActivation } from "../../data/ActivityShapes";

/** Source-guarded activities for Prone Deficiency. */
export default class ProneDeficiency extends _MonsterFeatureSupport {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    if ((/odd number/i).test(this.text)) {
      activities.push(
        this.extra("Prone: Odd or Even", "ddbProneDie00001", "utility", {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d6", name: "Odd: Incapacitated" }),
          activationOverride: specialActivation(
            "When the creature becomes Prone, apply Incapacitated on an odd roll. Use the saving throw at the end of its turns to end Incapacitated.",
          ),
        }),
      );
    }
    return activities;
  }
}
