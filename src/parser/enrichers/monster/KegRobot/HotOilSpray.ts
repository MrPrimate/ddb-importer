import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * "On a failed save, a creature takes 7 (1d8 + 3) fire damage and falls prone": the spray's own
 * damage and Prone. The later fire damage from the oil (when it is lit, or when the creature takes
 * fire damage before it dries) is rolled by hand.
 */
export default class HotOilSpray extends _MonsterFeatureSupport {

  get hit(): I5eDamagePart | null {
    const sentence = this.sentences(this.text).find((text) => (/^On a failed save\b/i).test(text));
    return sentence ? this.damageTokens(sentence)[0]?.part ?? null : null;
  }

  override get activity(): IDDBActivityData | null {
    const hit = this.hit;
    if (!hit) return null;
    return { data: { damage: damagePatch({ onSave: "half", parts: [hit] }) } };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bfalls prone\b/i).test(this.text)) return [];
    return [{ name: "Status: Prone", statuses: ["prone"] }];
  }

}
