import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class ChannelDivinityAbjureTheExtraplanar extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  /**
   * @returns {DDBActivityData}
   */
  override get activity(): IDDBActivityData {
    return {
      name: "Abjure the Extraplanar",
      targetType: "ally",
      addItemConsume: true,
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  /**
   * @returns {DDBEffectHint[]}
   */
  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Abjured",
      options: {
        durationSeconds: 60,
      },
      daeSpecialDurations: ["isDamaged"],
    }];
  }

}
