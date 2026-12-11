import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The hand or another creature within 5 feet gains a 30 ft flying speed for 1 minute. */
export default class PixieDust extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "1",
      data: { range: { units: "ft", value: "5", special: "" } },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const speed = this.text.match(/flying speed of (\d+) feet/i)?.[1] ?? "30";
    return [
      {
        name: "Pixie Dust: Flying",
        activityTypesMatch: ["utility"],
        options: {
          durationSeconds: 60,
          description: "If the creature is airborne when the effect ends, it falls safely to the ground, taking no damage and landing on its feet.",
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.upgradeChange(speed, 20, "system.attributes.movement.speeds.fly")],
      },
    ];
  }

}
