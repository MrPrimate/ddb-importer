import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The hexed target lets attack rolls and Unarmed Strikes against it score a Critical Hit on a 19 or
 * 20 (AC5e and midi grant the threshold; with neither, the effect is a reminder).
 */
export default class EvilEye extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        // the wording names no turn edge, but DDB ships an explicit 1-round duration, so
        // use the counted edge rather than inventing a source anchor (a pseudo expiry would
        // null the duration value)
        name: "Evil Eye: Increased Critical Range",
        options: {
          expiry: "turnStart",
          description: "Attack rolls and Unarmed Strikes against you score a Critical Hit on a roll of 19 or 20 on the d20.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("set=19", 20, "flags.automated-conditions-5e.grants.attack.criticalThreshold"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange("19", 20, "flags.midi-qol.grants.criticalThreshold"),
        ],
      },
    ];
  }

}
