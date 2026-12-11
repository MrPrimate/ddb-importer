import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The billowing smoke gives the giant half cover for 1 minute, or until it ends the effect. */
export default class FurnaceArmor extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bthe giant has half cover\b/i).test(this.text)) return [];
    return [
      {
        name: "Furnace Armor",
        statuses: ["coverHalf"],
        options: {
          durationSeconds: this.seconds(this.text) ?? 60,
          description: "Half cover while smoke billows from the armor. Ends after 1 minute, when the giant ends it as a bonus action, or when its fire rune is destroyed.",
        },
      },
    ];
  }

}
