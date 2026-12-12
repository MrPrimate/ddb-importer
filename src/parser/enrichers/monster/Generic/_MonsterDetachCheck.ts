import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { actionActivation } from "../../data/ActivityShapes";

/** Free action checks for detaching a creature or freeing stuck equipment. */
export default abstract class _MonsterDetachCheck extends _MonsterFeatureSupport {
  protected abstract get checkName(): string;

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = this.check();
    return check
      ? [
        this.extra(this.checkName, "ddbExtraCheck001", "check", {
          generateCheck: true,
          checkOverride: check,
          activationOverride: actionActivation(
            "Use the actor, reach, and eligibility requirements in the feature description. Remove the attachment or other condition on success.",
          ),
        }),
      ]
      : [];
  }
}
