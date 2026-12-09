import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A bonus action that wreathes the guard's melee weapon in flame until the end of its next turn,
 * adding the printed dice of fire damage to its melee weapon hits: a self use applying that damage
 * bonus, not a roll of the dice on use.
 */
export default class FlamingWeapon extends _MonsterFeatureSupport {

  get extraDamage(): string | null {
    const match = (/\bthe weapon deals an extra \d+ \((\d+d\d+)\) fire damage on a hit\b/i).exec(this.text);
    return match ? match[1] : null;
  }

  override get type(): IDDBActivityType | null {
    return this.extraDamage ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.extraDamage) return null;
    return { targetType: "self", rangeSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    const dice = this.extraDamage;
    if (!dice) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Flaming Weapon",
        changes: [
          C.ruleBonusChange("damage", `${dice}[fire]`, { conditions: C.MELEE_WEAPON_ATTACK_FILTER }),
        ],
        options: {
          expiry: "sourceEnd",
          description: `Melee weapon hits deal an extra ${dice} fire damage until the end of the guard's next turn.`,
        },
      },
    ];
  }

}
