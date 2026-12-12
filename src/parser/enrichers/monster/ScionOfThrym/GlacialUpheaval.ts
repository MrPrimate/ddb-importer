import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The upheaval's failed save deals the bludgeoning and cold damage up front. At the start of the
 * scion's next turn the ice falls on a second cylinder, a separate save with its own damage; the
 * parser reads only that later damage onto the first save.
 */
export default class GlacialUpheaval extends _MonsterFeatureSupport {

  get failParts(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((s) => (/^On a failed save, a creature takes\b/i).test(s)) ?? "";
    return this.damageTokens(sentence).map((token) => token.part);
  }

  get fallSentence(): string {
    return this.sentences(this.text).find((s) => (/\bmust succeed on a DC \d+ \w+ saving throw or take\b/i).test(s)) ?? "";
  }

  override get activity(): IDDBActivityData | null {
    const parts = this.failParts;
    return parts.length ? { primaryOnly: true, removeDamageParts: true, damageParts: parts } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.fallSentence;
    const radius = (/\b(\d+)-foot-radius\b/i).exec(sentence)?.[1];
    if (!sentence || !radius) return [];
    const target = _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "cylinder", size: radius });
    if (target.template) target.template.height = (/\b(\d+)-foot-high\b/i).exec(sentence)?.[1] ?? "";
    const extra = this.saveExtra("Falling Ice", "ddbGlacialFall01", sentence, {
      targetOverride: target,
      activationOverride: specialActivation("At the start of the scion's next turn"),
    });
    return extra ? [extra] : [];
  }

}
