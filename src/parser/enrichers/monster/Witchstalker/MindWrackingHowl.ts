import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save gives Disadvantage on saves to maintain concentration until the end of the
 * creature's next turn; dnd5e rolls concentration apart from the Constitution save.
 */
export default class MindWrackingHowl extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bdisadvantage on Constitution saving throws (?:made )?to maintain concentration\b[^.]*\buntil the end of its next turn\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Mind-Wracking Howl",
        activityTypesMatch: ["save"],
        changes: [C.concentrationRollModeChange(C.DISADVANTAGE)],
        options: { expiry: "targetEnd", description: "Disadvantage on saving throws to maintain concentration until the end of its next turn." },
      },
    ];
  }

}
