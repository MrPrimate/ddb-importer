import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "must succeed on a DC 13 Constitution saving throw or begin choking. The choking creature is
 * incapacitated until the end of its next turn": the condition is named only through the choking,
 * so the parser's save carries no effect.
 */
export default class SwordOfFathoms extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bchok\w*\b.*?\bincapacitated until the end of its next turn\b/i).test(this.text)) return [];
    return [
      {
        name: "Choking",
        statuses: ["Incapacitated"],
        activityTypesMatch: ["save"],
        options: { expiry: "targetEnd" },
      },
    ];
  }

}
