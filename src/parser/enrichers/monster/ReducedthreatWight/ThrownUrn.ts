import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * The urn's hit only deals its bludgeoning damage; the necrotic damage and paralysis come from a
 * creature touching the urn, so they belong to the parser's save, not to the attack.
 */
export default class ThrownUrn extends _MonsterFeatureSupport {

  get touchSentence(): string | null {
    return (/[^.]*\btouches an urn\b[^.]*?\d+ \(\d+d\d+\) \w+ damage[^.]*\./i).exec(this.text)?.[0].trim() ?? null;
  }

  get hitParts(): I5eDamagePart[] {
    const hit = (/\bHit: ([^.]+)\./).exec(this.text)?.[1];
    return hit ? this.damageTokens(hit).map((token) => token.part) : [];
  }

  get touchParts(): I5eDamagePart[] {
    const sentence = this.touchSentence;
    return sentence ? this.damageTokens(sentence).map((token) => token.part) : [];
  }

  override get activity(): IDDBActivityData | null {
    const hitParts = this.hitParts;
    if (!this.touchSentence || hitParts.length === 0) return null;
    return { data: { damage: damagePatch({ parts: hitParts }) } };
  }

  /**
   * The parser's save rolls the hit's base damage as an action; it is the touch's save, rolled when
   * a creature touches the urn, with the touch's damage.
   */
  override async cleanup(): Promise<void> {
    const parts = this.touchParts;
    const sentence = this.touchSentence;
    if (parts.length === 0 || !sentence) return;
    const save = this.activities.find((a) => a.type === "save");
    if (!save) return;
    save.name = "Touch Urn";
    save.activation = { ...save.activation, type: "special", value: null, condition: sentence };
    // the toucher can be anywhere, not within the throw's range
    save.range = { ...save.range, override: true, value: null, units: "any", special: "" };
    save.damage = { ...save.damage, includeBase: false, onSave: "none", parts };
  }

}
