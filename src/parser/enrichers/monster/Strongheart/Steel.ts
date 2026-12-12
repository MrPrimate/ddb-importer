import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * Once on each of his turns Strongheart can make the blade gleam, blinding the creature he hits
 * until the start of his next turn. The choice is his, so the Blinded rides on an activity of its
 * own, used on the hit he picks, rather than on every attack.
 */
export default class Steel extends _MonsterFeatureSupport {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const gleam = this.extra("Gleaming Blade", "ddbSteelGleaming", "utility", {
      activationOverride: specialActivation("Once on each of his turns, when Strongheart hits a creature with Steel"),
      rangeOverride: rangePatch({ units: "ft", value: "5" }),
    });
    gleam.overrides = { noConsumeTargets: true };
    return [gleam];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Steel: Blinded",
        statuses: ["Blinded"],
        activityMatch: "Gleaming Blade",
        options: { expiry: "sourceStart" },
      },
    ];
  }

}
