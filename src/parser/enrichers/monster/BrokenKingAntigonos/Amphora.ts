import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If there is not already a creature inside the amphora, the target is restrained inside. As an
 * action, the restrained creature can make a DC 14 Dexterity (Acrobatics) check, escaping from the
 * amphora on a success." The hit gives Restrained, beside the parser's escape check. Whether the
 * amphora is already occupied is checked by hand.
 */
export default class Amphora extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bthe target is restrained inside\b/i).test(this.text)) return [];
    return [
      {
        name: `${this.key}: Restrained`,
        statuses: ["Restrained"],
        activityTypesMatch: ["attack"],
        options: { transfer: false, description: "<p>Restrained inside the amphora until it escapes or the amphora is destroyed.</p>" },
      },
    ];
  }

}
