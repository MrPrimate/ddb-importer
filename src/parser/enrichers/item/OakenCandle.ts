import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Oaken Candle (The Griffon's Saddlebag: Book Two): lit as an action, it burns with a green flame
 * (bright light 5 feet, dim 5 more) for 1d8 + 4 hours, then is destroyed and an oak tree up to 30
 * feet tall grows in its place over 10 minutes, if there is room and solid ground. DDB's utility,
 * given the light and the burning time roll.
 */
export default class OakenCandle extends DDBEnricherData {

  static LIGHT = "Light the Candle";

  override get activity(): IDDBActivityData {
    return {
      name: OakenCandle.LIGHT,
      activationType: "action",
      activationCondition: "When it burns out the candle is destroyed (delete it) and an oak tree no more than 30 feet tall grows in its place over 10 minutes, if there is room and it stands on solid ground",
      overrideActivation: true,
      noTemplate: true,
      data: {
        roll: { formula: "1d8 + 4", name: "Hours Burning", prompt: false, visible: true },
        duration: specialDuration("1d8 + 4 hours (the roll)"),
        target: { override: true, affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Oaken Candle: Green Flame",
        activityMatch: OakenCandle.LIGHT,
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.bright"),
          helper.upgradeChange(10, 20, "token.light.dim"),
          helper.overrideChange("#4caf50", 20, "token.light.color"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The candle burns with a green flame: bright light in a 5-foot radius and dim light for an additional 5 feet. Remove this effect when it burns out or is put down.",
        },
      },
    ];
  }

}
