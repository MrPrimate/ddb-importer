import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * The half-dragon deals "damage of the type chosen for the Draconic Origin trait": acid, cold, fire,
 * lightning or poison, picked when the creature is made. The printed dice go out under all five
 * types, so the roll asks for the one chosen.
 */
export default class DragonsBreath extends _MonsterFeatureSupport {

  static ORIGIN_TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  /** The dice of a "28 (8d6) damage of the type chosen" clause. */
  static originDice(text: string): { number: number; denomination: number } | null {
    const match = text.match(/\((\d+)d(\d+)\) damage of the type chosen\b/i);
    return match ? { number: Number(match[1]), denomination: Number(match[2]) } : null;
  }

  static originPart(text: string): I5eDamagePart | null {
    const dice = DragonsBreath.originDice(text);
    if (!dice) return null;
    return _MonsterFeatureSupport.basicDamagePart({ ...dice, types: DragonsBreath.ORIGIN_TYPES, scalingMode: "none" });
  }

  override get activity(): IDDBActivityData | null {
    const part = DragonsBreath.originPart(this.text);
    if (!part) return null;
    return { data: { damage: damagePatch({ onSave: "half", parts: [part] }) } };
  }

}
