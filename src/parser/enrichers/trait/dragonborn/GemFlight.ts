import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class GemFlight extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Manifest Wings",
      activationType: "bonus",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Gem Flight",
        options: {
          durationSeconds: 60,
          description: "Spectral wings give you a flying speed equal to your walking speed, and you can hover.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
          DDBEnricherData.ChangeHelper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
      },
    ];
  }

}
