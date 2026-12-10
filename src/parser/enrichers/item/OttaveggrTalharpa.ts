import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ottaveggr Talharpa (Northlands Worldbook), once per dawn: allies within 60 feet who can hear it have
 * Advantage on saves against the Frightened condition and on Strength (Athletics) checks for 1 hour
 * (AC5e: the saves are automatic on a save whose rider statuses include Frightened; without AC5e the
 * saves are by hand).
 */
export default class OttaveggrTalharpa extends DDBEnricherData {

  static PLAY = "Play";

  override get activity(): IDDBActivityData {
    return {
      name: OttaveggrTalharpa.PLAY,
      activationType: "action",
      overrideActivation: true,
      targetType: "ally",
      targetCount: "",
      overrideTarget: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 60,
      overrideRange: true,
      data: { duration: activityDuration({ units: "hour", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Ottaveggr Talharpa",
      activityMatch: OttaveggrTalharpa.PLAY,
      changes: [helper.advantageSkillChange("ath")],
      ac5eChanges: [helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage")],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "Advantage on saving throws against the Frightened condition and on Strength (Athletics) checks for 1 hour.",
      },
    }];
  }

}
