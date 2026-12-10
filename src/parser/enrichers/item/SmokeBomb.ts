import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Smoke Bomb (Grim Hollow): thrown as a Utilize action to a space up to 30 feet away, it fills a
 * 10-foot-radius Sphere with Heavily Obscuring smoke for 1d4 + 2 rounds (half as long in wind).
 * Throwing it spends the bomb.
 */
export default class SmokeBomb extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      primaryOnly: true,
      addItemConsume: true,
      activationType: "action",
      activationCondition: "Utilize action",
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "10", width: "", height: "", units: "ft" },
        },
        duration: specialDuration("1d4 + 2 rounds, half as long in a windy area"),
        roll: { prompt: false, visible: true, formula: "1d4 + 2", name: "Rounds of smoke" },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
