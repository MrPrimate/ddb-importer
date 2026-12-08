import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Shadow Blend (shadow mastiffs, the black stirge, the shadow nymph): "While in dim light or
 * darkness, the shadow mastiff can use a bonus action to become invisible ... The invisibility lasts
 * until the shadow mastiff uses a bonus action to end it or until the shadow mastiff attacks, is in
 * bright light, or is incapacitated."
 * A utility (a bonus action where the text spends one to become invisible, else special) applies
 * the Invisible condition to the monster; DAE ends it on an attack, and the light and
 * incapacitation endings are left to the table. The light is not detected, so the effect is never
 * a passive one.
 */
export default class ShadowBlend extends _MonsterFeatureSupport {

  get becomesInvisible(): boolean {
    return (/\b(?:becomes?|turns?) invisible\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.becomesInvisible ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.becomesInvisible) return null;
    // "While in dim light or darkness, ...", "While not in sunlight, ...", "only while in dim light"
    const light = (/^While ((?:not )?in [^,]+),/i).exec(this.text)?.[1]
      ?? (/\bonly while ((?:not )?in [^,.]+)/i).exec(this.text)?.[1];
    // "can use a bonus action to become invisible" spends one; "becomes invisible" while in shadow
    // is automatic, the bonus action only ending it, so the effect is applied by a special use
    const bonus = (/\bbonus action to (?:become|turn) invisible\b|\binvisible as a bonus action\b|\buse this bonus action\b/i).test(this.text);
    return {
      targetSelf: true,
      noTemplate: true,
      activationType: bonus ? "bonus" : "special",
      activationCondition: light ? `While ${light}` : "",
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.becomesInvisible) return [];
    return [
      {
        name: `${this.key}: Invisible`,
        statuses: ["Invisible"],
        daeSpecialDurations: (/\buntil [^.]*\battacks\b/i).test(this.text) ? ["1Attack"] : [],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `<p>${this.text}</p>`,
        },
      },
    ];
  }

}
