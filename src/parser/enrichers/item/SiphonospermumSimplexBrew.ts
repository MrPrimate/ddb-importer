import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Siphonospermum simplex Brew (Dr Dhrolin's Dictionary of Dinosaurs): drinking it gives Advantage
 * on Wisdom saves for 1 hour. DDB's parse applied nothing.
 */
export default class SiphonospermumSimplexBrew extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { name: "Drink" };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Psychoactive Brew",
      options: { transfer: false, durationSeconds: 3600, description: "Advantage on Wisdom saving throws." },
      changes: [DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("wis")],
    }];
  }

}
