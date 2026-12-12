import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * A failed save takes the fire damage and one of two effects the witchkite picks: an attack the
 * target makes against another creature (by hand) or extra psychic damage. The parser puts both
 * damages on the save, so the save keeps the fire and the psychic is its own roll.
 */
export default class MalevolentFlare extends _MonsterFeatureSupport {

  get fireParts(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((s) => (/\bOn a failed save, the target takes \d+ \(\d+d\d+\)/i).test(s)) ?? "";
    return this.damageTokens(sentence).map((token) => token.part);
  }

  get optionParts(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((s) => (/^The target takes \d+ \(\d+d\d+\) \w+ damage\.?$/i).test(s.trim())) ?? "";
    return this.damageTokens(sentence).map((token) => token.part);
  }

  /** The save's range, so the extra roll reaches the same creature. */
  get range(): string | null {
    return (/\bat one creature it can see within (\d+) feet\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const fire = this.fireParts;
    if (fire.length === 0 || this.optionParts.length === 0) return null;
    return { primaryOnly: true, removeDamageParts: true, damageParts: fire };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.optionParts;
    if (this.fireParts.length === 0 || damageParts.length === 0) return [];
    return [
      this.extra("Psychic Flare", "ddbMalevolentPsy", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation("On a failed save, if the witchkite picks the psychic damage"),
        ...(this.range ? { rangeOverride: rangePatch({ units: "ft", value: this.range }) } : {}),
      }),
    ];
  }

}
