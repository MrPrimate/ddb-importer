import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A stat block's printed casting of a healing spell ("casts healing word, restoring 16 (4d4 + 6)
 * hit points to herself or another creature she can see within 60 feet of her"): the parser makes
 * a utility, so the feature becomes a heal of the printed dice on one creature at that range. A
 * title naming the casting's level ("Healing Word (4th Level)") spends a spell slot of that level.
 */
export default class CastHealing extends _MonsterFeatureSupport {

  get healing(): { formula: string; range: string } | null {
    const match = (/\brestoring \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) hit points to [^.]*?\bwithin (\d+) feet\b/i).exec(this.text);
    return match ? { formula: match[1], range: match[2] } : null;
  }

  get slotLevel(): string | null {
    return (/\((\d)(?:st|nd|rd|th) Level\)/i).exec(this.name)?.[1] ?? null;
  }

  override get type(): IDDBActivityType | null {
    return this.healing ? DDBEnricherData.ACTIVITY_TYPES.HEAL : null;
  }

  override get activity(): IDDBActivityData | null {
    const healing = this.healing;
    if (!healing) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeValue: Number(healing.range),
      rangeType: "ft",
      overrideRange: true,
      data: {
        healing: this.damage(healing.formula, "healing"),
        ...(this.slotLevel
          ? {
            consumption: {
              targets: [{ type: "spellSlots", value: "1", target: this.slotLevel, scaling: { mode: "", formula: "" } }],
              scaling: { allowed: false, max: "" },
            },
          }
          : {}),
      },
    };
  }

}
