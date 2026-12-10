import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Aegis of Radiance (The Griffon's Saddlebag: Book One): +1 AC beyond the Shield's (DDB's) and usable
 * as a holy symbol. Once per dawn (DDB's use), a bonus action and command word shatter it into shards
 * of light around you for 1 minute, protecting you as the Shield with your hands free (Shatter into
 * Light): bright light 20 feet and dim light 20 feet beyond, and Undead have Disadvantage on attack
 * rolls against you (AC5e).
 */
export default class AegisOfRadiance extends DDBEnricherData {

  static SHATTER = "Shatter into Light";

  override get activity(): IDDBActivityData {
    return {
      name: AegisOfRadiance.SHATTER,
      activationType: "bonus",
      activationCondition: "While holding the Shield, use its command word. It ends early if you dismiss it as a Bonus Action, have the Unconscious condition or die; the Shield then reforms at your feet or on your arm",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Aegis of Radiance: Shards of Light",
      activityMatch: AegisOfRadiance.SHATTER,
      changes: [
        helper.upgradeChange("20", 20, "token.light.bright"),
        helper.upgradeChange("40", 20, "token.light.dim"),
      ],
      ac5eChanges: [
        helper.ac5eChange("rollingActor.creatureType.includes('undead')", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Shards of light surround you, protecting you as the Shield with your hands free. They shed bright light in a 20-foot radius and dim light for an additional 20 feet, and Undead have Disadvantage on attack rolls against you. Keep the Shield equipped while the shards last so its Armor Class still counts.",
      },
    }];
  }

}
