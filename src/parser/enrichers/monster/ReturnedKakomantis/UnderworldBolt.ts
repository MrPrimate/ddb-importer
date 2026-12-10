import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Hit: 13 (2d8 + 2) necrotic damage, and the target can't regain hit points until the start of the
 * Returned's next turn. If the target is missing any of its hit points, it instead takes 17 (2d12 +
 * 2) necrotic damage." The parser splits the hit into its two attacks, and with two attacks it
 * places the healing block on neither, so both carry it here.
 */
export default class UnderworldBolt extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bcan't regain hit points until the start of\b[^.]*\bnext turn\b/i).test(this.text)) return [];
    return [
      {
        name: `${this.key}: No Healing`,
        activityTypesMatch: ["attack"],
        changes: [_MonsterFeatureSupport.ChangeHelper.damageImmunityChange("healing", 30)],
        options: { transfer: false, expiry: "sourceStart", description: "Can't regain Hit Points." },
      },
    ];
  }

}
