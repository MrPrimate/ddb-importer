import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Forgekeeper's Spark (The Griffon's Saddlebag: Book Two): a sentient coal whose fire spirit tends the
 * fire it is placed in (up to a 5-foot cube): no wind can put it out, it gives no smoke unless you
 * want it to, burns twice as long and keeps food at an ideal temperature. Advantage on checks with
 * cook's utensils or glassblower's, smith's or tinker's tools to heat and craft items in that fire
 * (an AC5e opt-in on those tools, or a disabled effect without AC5e); on a d20 of 15 or higher the
 * work takes half the time (by hand).
 */
export default class ForgekeepersSpark extends DDBEnricherData {

  static TOOLS = ["cook", "glassblower", "smith", "tinker"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Tend the Fire",
      activationType: "special",
      activationCondition: "Place the coal in a fire: the spirit emerges and tends a fire filling up to a 5-foot cube. Taken out of the fire, it stays with the burning coal for up to 1 minute",
      overrideActivation: true,
      data: {
        duration: specialDuration("Until the fire goes out or is doused"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on ability checks using cook's utensils or glassblower's, smith's or tinker's tools to heat and craft items in a fire the spirit tends. On a d20 roll of 15 or higher, the work takes half the time.";
    const tools = ForgekeepersSpark.TOOLS.map((tool) => `tool.${tool}`).join(" || ");
    return [
      {
        name: "Forgekeeper's Spark: Tended Fire",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; ${tools}; name=Forgekeeper's Spark; description=Heating and crafting items in the spirit's fire`, 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Forgekeeper's Spark: Tended Fire",
        ac5eNever: true,
        changes: ForgekeepersSpark.TOOLS.map((tool) => helper.rollModeChange(`system.tools.${tool}.roll.mode`, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect while working in the spirit's fire.` },
      },
    ];
  }

}
