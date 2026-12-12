import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * Creatures near the moving wurm save against bludgeoning damage and falling prone, while anchored
 * structures and objects take force damage with no save. The parser puts both rolls on the save,
 * so the force damage moves to an activity of its own for the objects.
 */
export default class EarthTremors extends _MonsterFeatureSupport {

  /** The object sentence: "Any structure or object anchored to the ground ... takes 10 (3d6) force damage." */
  get objectSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/^Any structure or object\b[^.]*\btakes \d+ \(\d+d\d+\)/i).test(sentence)) ?? null;
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.objectSentence;
    if (!sentence) return [];
    const damageParts = this.damageTokens(sentence).map((token) => token.part);
    if (damageParts.length === 0) return [];
    return [
      this.extra("Structures and Objects", "ddbEarthTremorOb", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation(sentence),
        targetOverride: _MonsterFeatureSupport.targetWith({ type: "object" }),
        rangeOverride: rangePatch({ units: "ft", value: "30" }),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const sentence = this.objectSentence;
    if (!sentence) return;
    const objectTypes = new Set(this.damageTokens(sentence).map((token) => token.type));
    const save = this.activities.find((activity) => activity.type === "save");
    if (!save?.damage) return;
    save.damage = {
      ...save.damage,
      parts: (save.damage.parts ?? []).filter((part) => !(part.types ?? []).some((type) => objectTypes.has(type))),
    };
  }

}
