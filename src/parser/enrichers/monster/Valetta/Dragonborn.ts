import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * A dragonborn's breath weapon written as a trait: the line of energy is used once and comes back
 * on a short or long rest ("but can't do this again until she finishes a short or long rest"),
 * which the parser does not read from that wording.
 */
export default class Dragonborn extends _MonsterFeatureSupport {

  get oncePerRest(): boolean {
    return (/\bcan[’']t do this again until (?:he|she|it|they) finish(?:es)? a short or long rest\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.oncePerRest) return null;
    return { addItemConsume: true, rangeSelf: true };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.oncePerRest) return null;
    return { uses: limitedUses({ max: "1", period: "sr" }) };
  }

}
