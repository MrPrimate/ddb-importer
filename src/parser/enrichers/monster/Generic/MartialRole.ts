import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Martial Role (sidekick Warrior): "has one of the following traits of your choice: Attacker. The
 * warrior gains a +2 bonus to attack rolls. Defender. The warrior gains the Protection reaction."
 * The Attacker bonus is a toggle, off until that role is picked; Protection is its own feature.
 */
export default class MartialRole extends _MonsterFeatureSupport {

  get attackBonus(): string | null {
    return this.text.match(/\bAttacker\.[^.]*?\+(\d+) bonus to attack rolls/i)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.attackBonus;
    if (!bonus) return [];
    return [
      {
        name: `${this.key}: Attacker`,
        options: {
          transfer: true,
          disabled: true,
          description: `Enable this effect when the Attacker role is chosen: a +${bonus} bonus to attack rolls.`,
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.ruleBonusChange("attack", bonus)],
      },
    ];
  }

}
