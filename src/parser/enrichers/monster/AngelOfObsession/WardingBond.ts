import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The angel can choose one creature it can see within 30 feet to become its ward ... While the
 * angel is within 10 feet of this ward, the ward gains a +4 bonus to saving throws": the chosen
 * creature takes a Ward effect with the bonus, kept until the ward dies or the angel picks another.
 * Automated Conditions 5e measures the 10 feet from the angel; without it the range is by hand.
 */
export default class WardingBond extends _MonsterFeatureSupport {

  get bonus(): string | null {
    return (/\bthe ward gains a \+(\d+) bonus to saving throws\b/i).exec(this.text)?.[1] ?? null;
  }

  /** Feet within which the angel must stay for the bonus to apply. */
  get bondDistance(): string {
    return (/\bwithin (\d+) feet of this ward\b/i).exec(this.text)?.[1] ?? "10";
  }

  override get activity(): IDDBActivityData | null {
    if (!this.bonus) return null;
    const range = (/\bchoose one creature it can see within (\d+) feet\b/i).exec(this.text)?.[1];
    return {
      targetType: "creature",
      targetCount: "1",
      ...(range ? { rangeValue: Number(range), rangeType: "ft", overrideRange: true } : {}),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.bonus;
    if (!bonus) return [];
    const distance = this.bondDistance;
    const C = _MonsterFeatureSupport.ChangeHelper;
    const lasts = "Lasts until the ward dies or the angel chooses a different ward; remove it then.";
    return [
      {
        name: `${this.key}: Ward`,
        ac5eNever: true,
        options: {
          expiry: null,
          durationSeconds: null,
          description: `+${bonus} to saving throws while the angel is within ${distance} feet of the ward: disable the effect while it is farther away. ${lasts}`,
        },
        changes: [C.ruleBonusChange("save", `+${bonus}`)],
      },
      {
        name: `${this.key}: Ward`,
        ac5eOnly: true,
        options: {
          expiry: null,
          durationSeconds: null,
          description: `+${bonus} to saving throws while the angel is within ${distance} feet of the ward (Automated Conditions 5e measures it). ${lasts}`,
        },
        ac5eChanges: [
          C.ac5eChange(`bonus=${bonus}; checkDistance(tokenId, effectOriginTokenId) <= ${distance}`, 20, "flags.automated-conditions-5e.save.bonus"),
        ],
      },
    ];
  }

}
