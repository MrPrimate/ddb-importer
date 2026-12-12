import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * For 1 minute Tasha gains a flying speed, immunity to poison damage and the Poisoned condition,
 * and Advantage on attack rolls against a creature missing any hit points, which needs the target's
 * hit points at the roll (AC5e only). Ending it early when incapacitated or dismissed is by hand.
 */
export default class AbyssalVisage extends _MonsterFeatureSupport {

  get flySpeed(): string | null {
    return (/\bgains a flying speed of (\d+) feet\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.flySpeed) return null;
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    const speed = this.flySpeed;
    if (!speed) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const text = this.text;
    const poisonDamage = (/\bimmune to poison damage\b/i).test(text);
    const poisonedCondition = (/\bimmune to\b[^.]*\bpoisoned condition\b/i).test(text);
    const woundedAdvantage = (/\badvantage\b[^.]*\bagainst any creature that doesn't have all (?:of )?its hit points\b/i).test(text);
    return [
      {
        name: "Abyssal Visage",
        activityTypesMatch: ["utility"],
        changes: [
          C.upgradeChange(speed, 20, "system.attributes.movement.speeds.fly"),
          ...(poisonDamage ? [C.damageImmunityChange("poison")] : []),
          ...(poisonedCondition ? [C.conditionImmunityChange("poisoned")] : []),
        ],
        ac5eChanges: woundedAdvantage
          ? [C.ac5eChange("opponentActor.attributes.hp.value < opponentActor.attributes.hp.max", 20, "flags.automated-conditions-5e.attack.advantage")]
          : [],
        options: {
          durationSeconds: 60,
          description: `Flying speed of ${speed} feet${poisonDamage ? ", immunity to poison damage" : ""}${poisonedCondition ? ", immunity to the Poisoned condition" : ""}${woundedAdvantage ? ", and Advantage on attack rolls against any creature missing hit points" : ""}, for 1 minute or until incapacitated or dismissed as a bonus action.`,
        },
      },
    ];
  }

}
