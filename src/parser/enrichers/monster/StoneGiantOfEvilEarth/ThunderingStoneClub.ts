import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The hit deals the club's bludgeoning damage to the target. The thunder burst, once per turn, hits
 * every creature other than the giant within the radius of the target, so it is its own damage
 * activity with that area rather than part of the hit.
 */
export default class ThunderingStoneClub extends _MonsterFeatureSupport {

  get burstSentence(): string {
    return this.sentences(this.text).find((s) => (/\bburst of \w+ energy that deals\b/i).test(s)) ?? "";
  }

  override get activity(): IDDBActivityData | null {
    return this.burstSentence ? { primaryOnly: true, removeDamageParts: true, noTemplate: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.burstSentence;
    const radius = (/\bwithin (\d+) feet of the target\b/i).exec(sentence)?.[1];
    const damageParts = this.damageTokens(sentence).map((token) => token.part);
    if (!radius || damageParts.length === 0) return [];
    return [
      this.extra("Thunder Burst", "ddbStoneClubBst1", "damage", {
        generateDamage: true,
        damageParts,
        targetOverride: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: radius }),
        activationOverride: specialActivation("Once per turn, after a hit, around the target (not the giant)"),
      }),
    ];
  }

}
