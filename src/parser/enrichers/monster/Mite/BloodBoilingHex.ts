import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The mite places a hex on a creature it can see within 60 feet of it for 1 minute ... whenever it
 * makes an attack roll, an ability check, or a saving throw, it must roll a d6 and subtract the
 * number rolled from the d20 roll": a penalty on the hexed creature, as Bane's. The hexed creature
 * ignoring it after attacking an ally with its reaction is by hand.
 */
export default class BloodBoilingHex extends _MonsterFeatureSupport {

  get hex(): { die: string; seconds: number } | null {
    const die = (/\bmust roll an? (d\d+) and subtract the number rolled from the d20 roll\b/i).exec(this.text)?.[1];
    if (!die) return null;
    const minutes = (/\bfor (\d+) minutes?\b/i).exec(this.text)?.[1];
    return { die: `1${die}`, seconds: minutes ? Number(minutes) * 60 : 60 };
  }

  override get activity(): IDDBActivityData | null {
    if (!this.hex) return null;
    return { targetType: "creature", targetCount: "1" };
  }

  override get effects(): IDDBEffectHint[] {
    const hex = this.hex;
    if (!hex) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const penalty = `-${hex.die}`;
    return [
      {
        name: "Blood Boiling Hex",
        options: { durationSeconds: hex.seconds },
        changes: [
          ...["mwak", "rwak", "msak", "rsak"].map((type) => C.signedAddChange(penalty, 0, `system.rolls.attack.${type}.bonus`)),
          C.signedAddChange(penalty, 20, "system.rolls.ability.check.bonus"),
          C.signedAddChange(penalty, 20, "system.rolls.ability.save.bonus"),
        ],
      },
    ];
  }

}
