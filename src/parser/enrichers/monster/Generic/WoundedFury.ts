import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * The 2014 quaggoth's Wounded Fury: "While it has 10 hit points or fewer, the quaggoth has advantage
 * on attack rolls. In addition, it deals an extra 7 (2d6) damage to any target it hits with a melee
 * attack." Both are rules on one passive effect, gated on the monster's own hit points: attack and
 * damage roll data carry the roller's hit points, and an attack activity's damage roll also carries
 * `roll.attack.type`, so the extra dice join melee damage rolls only. The parser's damage activity
 * for the extra dice would roll them a second time and is removed.
 */
export default class WoundedFury extends _MonsterFeatureSupport {

  /** The hit point threshold the fury starts at. */
  get threshold(): number | null {
    const match = (/\bWhile it has (\d+) hit points or fewer, [^.]* has advantage on attack rolls\b/i).exec(this.text);
    return match ? Number(match[1]) : null;
  }

  /** The extra melee dice, "deals an extra 7 (2d6) damage to any target it hits with a melee attack". */
  get extraDice(): string | null {
    return (/\bdeals an extra \d+ \((\d+d\d+)\) damage to any target it hits with a melee attack\b/i).exec(this.text)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const threshold = this.threshold;
    if (threshold === null) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const wounded: IEffectChangeFilter = { k: "attributes.hp.value", o: "lte", v: threshold };
    const dice = this.extraDice;
    return [
      {
        name: this.key,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `Advantage on attack rolls${dice ? `, and ${dice} extra damage on melee attacks,` : ""} while at ${threshold} hit points or fewer.`,
        },
        changes: [
          C.ruleAdvantageChange("attack", { conditions: [wounded] }),
          ...(dice ? [C.ruleBonusChange("damage", dice, { conditions: [wounded, C.MELEE_ATTACK_FILTER] })] : []),
        ],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.threshold === null || !this.extraDice) return;
    const activities = this.document.system.activities as Record<string, IActivityData>;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "damage") delete activities[id];
    }
  }

}
