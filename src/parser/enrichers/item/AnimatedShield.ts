import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Animated Shield: a Bonus Action animates it for a minute, hovering to protect you as if
 * wielded. The official 2024 item's shape: an "Animate" activity applying an "Animated Shield"
 * marker for the minute (the shield keeps giving its AC as it stays equipped). Used for both
 * printings, the 2014 command word being the same Bonus Action.
 */
export default class AnimatedShield extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Animate",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "bonus",
      targetType: "self",
      data: {
        duration: durationPatch({ units: "minute", value: "1", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Animated Shield",
        activityMatch: "Animate",
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The shield hovers in your space and protects you as if you were wielding it, leaving your hands free. It falls if you die or have the Incapacitated condition.",
        },
      },
    ];
  }

}
