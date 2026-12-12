import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * "Nonmagical objects in the cone that aren't being held or worn take 35 (10d6) thunder damage":
 * the objects' damage is rolled by hand, so only the creatures' damage is kept.
 */
export default class TrumpetOfBlasting extends _MonsterFeatureSupport {

  get creatureDamage(): I5eDamagePart | null {
    const sentence = this.sentences(this.text).find((text) => (/^On a failed save, a creature takes\b/i).test(text));
    return sentence ? this.damageTokens(sentence)[0]?.part ?? null : null;
  }

  override get activity(): IDDBActivityData | null {
    const part = this.creatureDamage;
    if (!part || !(/\bobjects in the cone\b/i).test(this.text)) return null;
    return { data: { damage: damagePatch({ onSave: "half", parts: [part] }) } };
  }

}
