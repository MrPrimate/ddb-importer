import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

const THROW_ID = "ddbTentacleThrow";

/**
 * "If the target doesn't escape by the end of its next turn, Tromokratis throws the target up to 60
 * feet in a straight line. The target lands prone and takes 21 (6d6) bludgeoning damage." The hit
 * rolls only the weapon's damage; the throw is a damage roll of its own that leaves the target
 * Prone.
 */
export default class TentacleGrasp extends _MonsterFeatureSupport {

  get throwSentence(): string | null {
    const sentences = this.sentences(this.text);
    const index = sentences.findIndex((sentence) => (/\bthrows the target\b/i).test(sentence));
    if (index === -1) return null;
    const landing = sentences.slice(index, index + 2).join(" ");
    return (/\blands prone\b/i).test(landing) && this.damageTokens(landing).length > 0 ? landing : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.throwSentence) return null;
    return { primaryOnly: true, removeDamageParts: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const landing = this.throwSentence;
    if (!landing) return [];
    const activity = this.extra("Throw", THROW_ID, "damage", {
      generateDamage: true,
      damageParts: this.damageTokens(landing).map((token) => token.part),
      activationOverride: specialActivation("The grappled target fails to escape by the end of its next turn."),
    });
    // extra() keeps secondary rolls effect-free; this one carries the landing's Prone, and only
    // that, as the hit's Grappled is already on the target
    activity.overrides = { ...activity.overrides, noeffect: false, namedEffectsOnly: true };
    return [activity];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.throwSentence) return [];
    return [
      {
        name: "Thrown: Prone",
        statuses: ["Prone"],
        activityMatch: "Throw",
        options: { transfer: false },
      },
    ];
  }

}
