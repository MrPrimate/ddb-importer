import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Soothsalts (Explorer's Guide to Wildemount): a dose gives Advantage on Intelligence checks for 1d4
 * hours, and each dose calls for a DC 15 Constitution save against gaining a level of exhaustion
 * (cumulative). The level is added by hand, as a status effect cannot stack levels.
 */
export default class Soothsalts extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: specialDuration("1d4 hours"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Soothsalts",
        onSave: true,
        changes: [
          DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("int"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Advantage on Intelligence checks for 1d4 hours. On a failed save you also gain one level of exhaustion (add it by hand; each dose stacks).",
        },
      },
    ];
  }

}
