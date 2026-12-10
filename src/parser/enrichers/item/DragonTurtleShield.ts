import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Dragon Turtle Shield (The Griffon's Saddlebag: Book One): when you take fire damage while holding it,
 * a reaction and command word halve that damage and fill a 45-foot-diameter emanation from you with
 * Heavily Obscuring steam for 1 minute (Superheated Steam). Once used, it refills at dawn or after an
 * hour in salt water: its own use, restored at dawn (the salt water by hand).
 */
export default class DragonTurtleShield extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Superheated Steam",
      activationType: "reaction",
      activationCondition: "You take Fire damage while holding the shield: that damage is halved, and the area is Heavily Obscured by steam that stays where it is until a strong wind disperses it. The shield also regains this use after an hour submerged in nonmagical salt water (restore it by hand)",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        range: { override: true, value: null, units: "self", special: "" },
        target: {
          override: true,
          affects: { type: "", count: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "22.5", width: "", height: "", units: "ft", stationary: true },
        },
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

}
