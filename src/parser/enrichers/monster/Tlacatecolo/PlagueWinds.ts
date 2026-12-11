import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save poisons the creature, and while poisoned this way it can't regain hit points. The
 * exhaustion comes only from the hourly saves after that, by hand, not from the wind itself.
 */
export default class PlagueWinds extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bbecome poisoned\b/i).test(this.text)) return [];
    const noHealing = (/\bcan't regain hit points\b/i).test(this.text);
    return [
      {
        name: "Plague Winds: Poisoned",
        statuses: ["Poisoned"],
        activityTypesMatch: ["save"],
        options: {
          description: "Poisoned and unable to regain hit points. At the end of every hour it makes the Constitution save or gains 1 level of exhaustion (it succeeds in direct sunlight); magic that ends a poison or disease ends it only while the creature is in direct sunlight.",
        },
        changes: noHealing ? [_MonsterFeatureSupport.ChangeHelper.damageImmunityChange("healing", 30)] : [],
      },
    ];
  }

}
