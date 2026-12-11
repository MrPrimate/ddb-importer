import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The target's failed save deals the first Psychic damage to it, and the echoes deal the second to
 * up to three other creatures of the speaker's choice within 30 feet of the target, as an activity
 * of its own.
 */
export default class SufferingEchoes extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const [target] = this.damageTokens(this.text);
    if (!target) return null;
    return {
      removeDamageParts: true,
      damageParts: [target.part],
      data: { damage: { onSave: "none" } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const echoes = this.damageTokens(this.text)[1];
    if (!echoes) return [];
    return [
      this.extra("Echoes", "ddbSufferingEcho", "damage", {
        generateDamage: true,
        damageParts: [echoes.part],
        activationOverride: { type: "special", value: null, condition: "The target fails the saving throw: up to three other creatures within 30 feet of it" },
        targetOverride: { affects: { type: "creature", count: "3", choice: true }, template: { type: "" } },
        // the 30 feet run from the first target, not from the speaker
        rangeOverride: { units: "spec", special: "Within 30 feet of the target" },
      }),
    ];
  }

}
