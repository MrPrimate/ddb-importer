import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "Sauriv has disadvantage on all Wisdom (Perception) checks." */
export default class FadingEyesight extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bdisadvantage on all Wisdom \(Perception\) checks\b/i).test(this.text)) return [];
    return [
      {
        name: "Fading Eyesight",
        options: { transfer: true, description: "Disadvantage on Wisdom (Perception) checks." },
        changes: [_MonsterFeatureSupport.ChangeHelper.disadvantageSkillChange("prc")],
      },
    ];
  }

}
