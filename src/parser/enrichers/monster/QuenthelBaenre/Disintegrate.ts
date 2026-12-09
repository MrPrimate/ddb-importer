import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Quenthel's throne casting of disintegrate: the text gives the save DC and the damage on a failed
 * save but not the ability, range or target, which are the spell's (a Dexterity save, one creature
 * within 60 feet). The parser builds a bare damage roll, so it becomes the save, dealing nothing on
 * a success.
 */
export default class Disintegrate extends _MonsterFeatureSupport {

  get dc(): string | null {
    return (/\bsave DC (\d+)\b/i).exec(this.text)?.[1] ?? null;
  }

  get failDamage(): I5eDamagePart | null {
    const match = (/\bfails its saving throw takes (\d+d\d+(?:\s*\+\s*\d+)?) (\w+) damage\b/i).exec(this.text);
    if (!match) return null;
    return this.damage(match[1].replace(/\s/g, ""), match[2].toLowerCase());
  }

  override get type(): IDDBActivityType | null {
    return this.dc && this.failDamage ? _MonsterFeatureSupport.ACTIVITY_TYPES.SAVE : null;
  }

  override get activity(): IDDBActivityData | null {
    const dc = this.dc;
    const part = this.failDamage;
    if (!dc || !part) return null;
    return {
      activationCondition: "While seated on her throne",
      data: {
        range: { override: true, value: "60", units: "ft", special: "" },
        target: {
          override: true,
          affects: { type: "creature", count: "1", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        save: { ability: ["dex"], dc: { calculation: "", formula: dc } },
        damage: { onSave: "none", parts: [part] },
      },
    };
  }

}
