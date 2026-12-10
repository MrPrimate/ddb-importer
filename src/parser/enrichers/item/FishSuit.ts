import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Fish Suit (Spelljammer: Adventures in Space): air in an airless environment and immunity to harmful
 * gases while worn (text), and a swimming speed equal to your walking speed underwater, or a flying
 * speed equal to it with no gravity. DDB's modifiers gave both speeds always: they are disabled
 * effects to enable in those places. Donning or doffing takes a minute.
 */
export default class FishSuit extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Don or Doff",
      activationType: "minute",
      activationValue: 1,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const speed = (mode: string, where: string) => ({
      name: `Fish Suit: ${where}`,
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `A ${mode === "swim" ? "swimming" : "flying"} speed equal to your walking speed. Enable this effect ${where === "Underwater" ? "underwater" : "where there is no gravity"}.`,
      },
      changes: [helper.upgradeChange("@attributes.movement.speeds.walk", 20, `system.attributes.movement.speeds.${mode}`)],
    });
    return [speed("swim", "Underwater"), speed("fly", "No Gravity")];
  }

}
