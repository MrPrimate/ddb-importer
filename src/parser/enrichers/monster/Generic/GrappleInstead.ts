import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

const GRAPPLE_ID = "ddbGrappleInstd1";

/**
 * "Instead of dealing damage, the vampire can grapple the target (escape DC 18)": the parser builds
 * the attack and the escape check but nothing that grapples, as the text names no Grappled
 * condition. A special use beside the attack carries the Grappled effect, applied on a hit when the
 * monster grapples instead of dealing damage. Resolved by text, as the wording sits on unarmed
 * strikes, claws and slams under many names; a Claws that the Grapple Conditions name row takes
 * first gets the same use through the static helpers.
 */
export default class GrappleInstead extends _MonsterFeatureSupport {

  static MATCH = /\binstead of dealing damage, [^.]*?\bcan grapple the target\b/i;

  static matches(text: string): boolean {
    return GrappleInstead.MATCH.test(text);
  }

  get grapples(): boolean {
    return GrappleInstead.matches(this.text);
  }

  /** The special use carrying the Grappled, shared with GrappleConditions for Claws that grapple instead. */
  static insteadActivities(support: _MonsterFeatureSupport): IDDBAdditionalActivity[] {
    if (!GrappleInstead.matches(support.text)) return [];
    const activity = support.extra("Grapple Instead", GRAPPLE_ID, "utility", {
      activationOverride: specialActivation("On a hit, grapple the target instead of dealing damage"),
    });
    // extra() keeps secondary rolls effect-free; this activity exists to carry the Grappled effect
    activity.overrides = { ...activity.overrides, noeffect: false };
    return [activity];
  }

  /** The Grappled effect linked to the Grapple Instead use. */
  static insteadEffects(support: _MonsterFeatureSupport): IDDBEffectHint[] {
    if (!GrappleInstead.matches(support.text)) return [];
    return [
      {
        name: `${support.key}: Grappled`,
        activityMatch: "Grapple Instead",
        statuses: ["Grappled"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `<p>${support.text}</p>`,
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return GrappleInstead.insteadActivities(this);
  }

  override get effects(): IDDBEffectHint[] {
    return GrappleInstead.insteadEffects(this);
  }

}
