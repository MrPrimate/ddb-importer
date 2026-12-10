import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Black Sap (Explorer's Guide to Wildemount): a dose makes the creature immune to the charmed and
 * frightened conditions for 1d6 hours, and each dose calls for a DC 15 Constitution save against
 * being poisoned for 2d4 hours (cumulative with more doses). Both durations are rolled, so the
 * effects state them rather than a fixed time.
 */
export default class BlackSap extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: specialDuration("1d6 hours (charm and fear immunity); 2d4 hours (poisoned)"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Black Sap",
        onSave: true,
        changes: [
          helper.conditionImmunityChange("charmed"),
          helper.conditionImmunityChange("frightened"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You can't be charmed or frightened for 1d6 hours.",
        },
      },
      {
        name: "Black Sap: Poisoned",
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Poisoned for 2d4 hours; each further dose that you fail the save against adds its own.",
        },
      },
    ];
  }

}
