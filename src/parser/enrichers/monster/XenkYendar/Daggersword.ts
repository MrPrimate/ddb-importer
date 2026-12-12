import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { actionActivation, meleeWeaponAttack, rangePatch } from "../../data/ActivityShapes";

/**
 * Two forms in one action: the Longsword attack (the parser's, with one radiant part, not one per
 * form), its two-handed roll, and the Shortsword and Dagger attack. The parser does not treat the
 * daggersword as a Versatile weapon, and dnd5e's two-handed mode would offer the larger die to the
 * shortsword form too, so the two-handed Longsword is its own attack. Which form is current is the
 * GM's to track through Daggersword Shift.
 */
export default class Daggersword extends _MonsterFeatureSupport {

  static LABELS = ["Longsword", "Shortsword and Dagger"];

  static LONGSWORD_FORM = "The daggersword is in its longsword form";

  static SHORTSWORD_FORM = "The daggersword is in its shortsword and dagger form";

  option(label: string): string {
    return this.optionText(label, Daggersword.LABELS) ?? "";
  }

  get shortsword(): string {
    return this.option("Shortsword and Dagger");
  }

  /** The two-handed roll: the "if used with two hands" part replaces the one-handed base. */
  get twoHandedParts(): I5eDamagePart[] {
    const longsword = this.option("Longsword");
    const tokens = this.damageTokens(longsword);
    const twoHanded = tokens.find((token) => (/^,?\s*if used with two hands\b/i).test(longsword.slice(token.end)));
    if (!twoHanded) return [];
    return tokens.filter((token, index) => index > 0 && token.index >= twoHanded.index).map((token) => token.part);
  }

  override get activity(): IDDBActivityData | null {
    return this.shortsword ? { name: "Longsword", primaryOnly: true, activationCondition: Daggersword.LONGSWORD_FORM } : null;
  }

  attack(name: string, id: string, option: string, damageParts: I5eDamagePart[], condition: string): IDDBAdditionalActivity | null {
    const bonus = (/([+-]\d+) to hit\b/i).exec(option)?.[1];
    if (!bonus || damageParts.length === 0) return null;
    return this.extra(name, id, "attack", {
      generateAttack: true,
      generateDamage: true,
      attackOverride: meleeWeaponAttack({ bonus: bonus.replace(/^\+/, ""), flat: true }),
      damageParts,
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "creatureOrObject", count: "1" }),
      rangeOverride: rangePatch({ units: "ft", value: "5" }),
      activationOverride: actionActivation(condition),
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const option = this.shortsword;
    if (!option) return [];
    return [
      this.attack("Longsword (Two-Handed)", "ddbDaggerswdLs02", this.option("Longsword"), this.twoHandedParts, `${Daggersword.LONGSWORD_FORM}, wielded with two hands`),
      this.attack("Shortsword and Dagger", "ddbDaggerswdSd01", option, this.damageTokens(option).map((token) => token.part), Daggersword.SHORTSWORD_FORM),
    ].filter((activity): activity is IDDBAdditionalActivity => activity !== null);
  }

  override async cleanup(): Promise<void> {
    const longsword = this.activities.find((activity) => activity.type === "attack" && activity.name === "Longsword");
    if (!longsword?.damage?.parts) return;
    const seen = new Set<string>();
    longsword.damage = {
      ...longsword.damage,
      parts: longsword.damage.parts.filter((part) => {
        const key = `${part.number}d${part.denomination}+${part.bonus ?? ""}:${[...(part.types ?? [])].join(",")}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }),
    };
  }

}
