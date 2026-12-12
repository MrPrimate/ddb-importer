import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { bonusActivation } from "../../data/ActivityShapes";

/**
 * The monster conjures a spectral dagger within range and makes a melee spell attack ("+10 to hit")
 * with it against a creature within 5 feet of the dagger; on later turns, as a bonus action, it can
 * move the dagger up to 20 feet and attack again. The parser reads the conjuring as a damage roll;
 * the conjuring is the spell attack, and the later attacks an attack that spends no use.
 */
export default class SpectralDagger extends _MonsterFeatureSupport {

  get strike(): { bonus: string; part: I5eDamagePart; range: number | null } | null {
    // the choldrith's text drops the bracket after "+4 to hit"
    const bonus = this.text.match(/\bmelee spell attack \(\+(\d+) to hit\b/i)?.[1];
    const hit = this.text.match(/\bthe target takes \d+ \((\d+d\d+(?: ?[+-] ?\d+)?)\) (\w+) damage\b/i);
    if (!bonus || !hit) return null;
    const range = this.text.match(/\bconjures\b[^.]*?\bwithin (\d+) feet\b/i)?.[1];
    return {
      bonus,
      part: this.damage(hit[1], hit[2].toLowerCase(), { recurring: true }),
      range: range ? Number(range) : null,
    };
  }

  get attack(): Partial<I5eActivityAttack> {
    return { ability: "", type: { value: "melee", classification: "spell" } } as Partial<I5eActivityAttack>;
  }

  override get type(): IDDBActivityType | null {
    return this.strike ? _MonsterFeatureSupport.ACTIVITY_TYPES.ATTACK : null;
  }

  override get activity(): IDDBActivityData | null {
    const strike = this.strike;
    if (!strike) return null;
    return {
      flatAttack: strike.bonus,
      removeDamageParts: true,
      damageParts: [strike.part],
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      ...(strike.range ? { rangeValue: strike.range, rangeType: "ft", overrideRange: true } : {}),
      data: { attack: this.attack } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const strike = this.strike;
    if (!strike) return [];
    return [
      this.extra("Move and Attack", "ddbSpectralDagr2", "attack", {
        generateAttack: true,
        generateDamage: true,
        attackOverride: { ...this.attack, bonus: strike.bonus, flat: true } as I5eActivityAttack,
        damageParts: [strike.part],
        // the dagger can have moved anywhere since it was conjured, so the attack's reach is the dagger's
        activationOverride: bonusActivation(
          "On a later turn while the dagger lasts: move it up to 20 feet, then attack a creature within 5 feet of it",
        ),
      }),
    ];
  }

}
