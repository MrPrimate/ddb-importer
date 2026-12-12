import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Lord Soth's domain holds two unrelated rolls: the closed borders' "5 (1d10) Fire damage plus 5
 * (1d10) Necrotic damage" for entering or starting a turn in the Mists, with no save, and "Guilt of
 * Sithicus", a DC 10 Constitution save after a Long Rest whose failure is one Exhaustion level.
 * The parser put the border damage on the save; the save keeps only the Exhaustion and the damage
 * becomes its own activity. Neither is a lair action.
 */
export default class NedragaardKeep extends _MonsterFeatureSupport {

  get borderDamage(): { formula: string; type: string }[] {
    const sentence = this.text.split(/(?<=\.)\s+/).find((s) => (/\benters the Mists\b/i).test(s)) ?? "";
    return [...sentence.matchAll(/\((\d+d\d+)\) (\w+) damage/gi)]
      .map((match) => ({ formula: match[1], type: match[2].toLowerCase() }))
      .filter((part) => _MonsterFeatureSupport.allDamageTypes().includes(part.type));
  }

  get guiltSave(): boolean {
    return (/\bfinishes a Long Rest\b[^.]*\bsaving throw or gain 1 Exhaustion level\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.guiltSave) return null;
    return {
      name: "Guilt of Sithicus",
      activationType: "special",
      activationCondition: "A creature other than Lord Soth and his allies finishes a Long Rest in the domain",
      data: { damage: damagePatch({ parts: [] }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const parts = this.borderDamage;
    if (!this.guiltSave || parts.length === 0) return [];
    return [
      {
        init: { name: "Closing the Borders", type: "damage" },
        overrides: {
          type: "damage",
          activationType: "special",
          activationCondition: "A creature enters the burning Mists for the first time on a turn or starts its turn there",
          noeffect: true,
          noConsumeTargets: true,
          data: { damage: damagePatch({ parts: parts.map((part) => this.damage(part.formula, part.type)) }) },
        },
      },
    ];
  }

}
