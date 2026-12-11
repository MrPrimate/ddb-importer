import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, limitedUses, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Stitching Needle (Grim Hollow): sewing shut the mouth of a willing, Unconscious or Incapacitated
 * creature takes 10 minutes; the creature can't speak or cast spells with Verbal components and gains
 * 60-foot telepathy until the stitches are removed (1 minute). The needle is not used up, so DDB's
 * single use is cleared. The effect adds the telepathy; the lost speech and Verbal components are
 * by hand.
 */
export default class StitchingNeedle extends DDBEnricherData {

  static STITCH = "Stitch a Mouth Shut";

  override get activity(): IDDBActivityData {
    return {
      name: StitchingNeedle.STITCH,
      noConsumeTargets: true,
      activationType: "minute",
      activationValue: 10,
      activationCondition: "A willing, Unconscious or Incapacitated creature. Removing the stitches takes 1 minute",
      data: {
        range: touchRange(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ contiguous: false, type: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "perm", special: "Until the stitches are removed" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: limitedUses({ max: "" }) } } };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Mouth Stitched Shut",
      activityMatch: StitchingNeedle.STITCH,
      changes: [
        DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.traits.languages.communication.telepathy.value"),
      ],
      options: {
        transfer: false,
        durationSeconds: null,
        description: "Your mouth is sewn shut: you can't speak or cast spells with a Verbal component, and you communicate by telepathy out to 60 feet. Removing the stitches takes 1 minute.",
      },
    }];
  }

}
