import _MonsterArmorClass from "./_MonsterArmorClass";

/**
 * Shield reactions that print their AC bonus: the Master Sage's own "+5 bonus to AC" until the
 * start of its next turn, and the Shield Guardian's "+2 bonus to the wearer's AC" for its amulet's
 * wearer. A Shield that casts the spell, or a shield weapon, prints no bonus and keeps the
 * parser's activity.
 */
export default class Shield extends _MonsterArmorClass {
  get #forWearer(): boolean {
    return (/\bwearer\b/i).test(this.text);
  }

  protected override get selfTarget(): boolean {
    return !this.#forWearer;
  }

  /** The wearer's bonus is against the one attack: DAE's isAttacked ends it once midi-qol reports the attack, as Parry's does; otherwise at turn end. */
  protected override get daeSpecialDurations(): TDAEOnlySpecialDuration[] | undefined {
    return this.#forWearer ? ["isAttacked"] : undefined;
  }

  protected override get effectNote(): string | null {
    return this.#forWearer ? "The bonus is against the triggering attack only: remove the effect once that attack resolves (midi-qol does so itself)." : null;
  }

  /** "The spellsword casts Shield ... has a +5 bonus to AC": the cast's spell carries the bonus. */
  override get benefit(): { changes: IActiveEffectChangeData[]; expiry: T5eEffectExpiry } | null {
    if ((/\bcasts (?:the )?Shield\b/i).test(this.text)) return null;
    return super.benefit;
  }
}
