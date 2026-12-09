import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Vigilant: "The giant can't be surprised." dnd5e treats Surprised as a condition a creature can be
 * immune to (its initiative disadvantage is skipped), so the trait is a transfer effect adding that
 * immunity. Other Vigilant wordings (drawing a weapon and moving when rolling Initiative) are left
 * to the description.
 */
export default class Vigilant extends _MonsterFeatureSupport {

  get cannotBeSurprised(): boolean {
    return (/\b(?:can't|cannot|can not) be surprised?\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.cannotBeSurprised) return [];
    return [
      {
        name: `${this.key}: Surprised Immunity`,
        changes: [_MonsterFeatureSupport.ChangeHelper.conditionImmunityChange("surprised")],
        options: {
          transfer: true,
          description: `<p>${this.text}</p>`,
        },
      },
    ];
  }

}
