import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { actionActivation, activityRoll, descriptionPatch } from "../../data/ActivityShapes";

/** Source-guarded activities for Berserk. */
export default class Berserk extends _MonsterFeatureSupport {
  override get activity(): IDDBActivityData | null {
    if ((/roll (?:a |1)d6/i).test(this.text)) {
      return {
        name: "Berserk Check",
        activationType: "special",
        targetSelf: true,
        noConsumeTargets: true,
        data: {
          roll: activityRoll({ formula: "1d6", name: "Berserk" }),
          description: descriptionPatch({ value: `<p>${this.text}</p>` }),
        },
      };
    }
    return null;
  }

  override get type(): IDDBActivityType | null {
    return this.activity ? "utility" : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    const check = this.check();
    if (check) {
      activities.push(
        this.extra("Calm Check", "ddbExtraCheck001", "check", {
          generateCheck: true,
          checkOverride: check,
          activationOverride: actionActivation(
            "Use the actor, reach, and eligibility requirements in the feature description. Remove the attachment or other condition on success.",
          ),
        }),
      );
    }
    return activities;
  }
}
