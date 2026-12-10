import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The shield's standing AC bonus against ranged attacks, beside the parser's reaction to become
 * the target of a ranged attack. As on the Arrow-Catching Shield item, AC5e's modifyAC carries the
 * bonus; without AC5e it is a disabled toggle, since left on it would count against melee attacks.
 */
export default class ArrowCatchingShield extends _MonsterFeatureSupport {

  get bonus(): string | null {
    return (/\bgains a \+(\d+) bonus to AC against ranged attacks\b/i).exec(this.text)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.bonus;
    if (!bonus) return [];
    const name = `${this.key}: +${bonus} AC vs Ranged`;
    const description = `+${bonus} AC against ranged attacks while he wields the shield.`;
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          _MonsterFeatureSupport.ChangeHelper.ac5eChange(
            `bonus=${bonus}; actionType.rwak || actionType.rsak`,
            20,
            "flags.automated-conditions-5e.modifyAC",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [_MonsterFeatureSupport.ChangeHelper.unsignedAddChange(bonus, 20, "system.attributes.ac.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${description} Enable this effect when a ranged attack targets him.`,
        },
      },
    ];
  }

}
