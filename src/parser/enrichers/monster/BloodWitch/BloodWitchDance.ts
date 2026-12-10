import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "The witch can use a bonus action to control the movement of one creature cursed by its hex spell." */
export default class BloodWitchDance extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bcan use a bonus action to\b/i).test(this.text)) return null;
    return { activationType: "bonus", overrideActivation: true };
  }

}
