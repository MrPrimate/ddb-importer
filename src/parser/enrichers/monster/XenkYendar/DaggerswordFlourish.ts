import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { actionActivation, damagePatch, rangePatch } from "../../data/ActivityShapes";

/**
 * One option per daggersword form. Longsword: the blade flies at one creature within 30 feet, whose
 * failed Dexterity save deals the piercing damage and knocks it prone. Shortsword and Dagger: each
 * creature of Xenk's choice within 10 feet saves for half the piercing damage, and a failure gives
 * it Disadvantage on attack rolls until the start of Xenk's next turn. The second option's text
 * says "Dexterity throw", so its save falls back to the first's.
 */
export default class DaggerswordFlourish extends _MonsterFeatureSupport {

  static LABELS = ["Longsword", "Shortsword and Dagger"];

  option(label: string): string {
    return this.optionText(label, DaggerswordFlourish.LABELS) ?? "";
  }

  get longswordParts(): I5eDamagePart[] {
    return this.damageTokens(this.option("Longsword")).map((token) => token.part);
  }

  override get activity(): IDDBActivityData | null {
    const parts = this.longswordParts;
    if (parts.length === 0) return null;
    return {
      name: "Longsword",
      primaryOnly: true,
      activationCondition: "The daggersword is in its longsword form",
      removeDamageParts: true,
      damageParts: parts,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeValue: 30,
      rangeType: "ft",
      overrideRange: true,
      data: { damage: damagePatch({ onSave: "none" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const option = this.option("Shortsword and Dagger");
    const radius = (/\bwithin (\d+) feet of him\b/i).exec(option)?.[1];
    if (!option || !radius) return [];
    const extra = this.saveExtra("Shortsword and Dagger", "ddbFlourishSd001", option, {
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "creature", choice: true }, { type: "radius", size: radius }),
      rangeOverride: rangePatch({ units: "self" }),
      activationOverride: actionActivation("The daggersword is in its shortsword and dagger form"),
    }, this.save(option) ?? this.save(this.option("Longsword")));
    if (!extra) return [];
    // the failed save's attack Disadvantage is linked to this activity
    extra.overrides = { ...extra.overrides, noeffect: false };
    return [extra];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const effects: IDDBEffectHint[] = [];
    if ((/\bknocked prone\b/i).test(this.option("Longsword"))) {
      effects.push({ name: "Status: Prone", statuses: ["Prone"], activityMatch: "Longsword" });
    }
    if ((/\bdisadvantage on attack rolls until the start of\b/i).test(this.option("Shortsword and Dagger"))) {
      effects.push({
        name: "Daggersword Flourish: Attack Disadvantage",
        activityMatch: "Shortsword and Dagger",
        changes: [_MonsterFeatureSupport.ChangeHelper.disadvantageAttackChange()],
        options: { expiry: "sourceStart", description: "Disadvantage on attack rolls until the start of Xenk's next turn." },
      });
    }
    return effects;
  }

}
