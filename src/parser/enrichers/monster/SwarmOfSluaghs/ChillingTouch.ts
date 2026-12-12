import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Chilling Touch: a failed Constitution save leaves the target "unable to regain hp for 1 minute",
 * wording the parser's healing block does not read, so the save carries healing immunity here.
 */
export default class ChillingTouch extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bunable to regain (?:hp|hit points) for 1 minute\b/i).test(this.text)) return [];
    return [
      {
        name: "Chilling Touch: No Healing",
        activityTypesMatch: ["save"],
        changes: [_MonsterFeatureSupport.ChangeHelper.damageImmunityChange("healing", 30)],
        options: { durationSeconds: 60, description: "Can't regain hit points. Repeat the save at the end of each turn." },
      },
    ];
  }

}
