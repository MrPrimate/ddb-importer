import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class GhostlyGaze extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    if (this.is2014) {
      return {
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      };
    } else {
      return null;
    }
  }

  override get override(): IDDBOverrideData | null {
    if (this.is2014) {
      return {
        uses: limitedUses({
          max: "1",
          spent: this.ddbParser?.ddbData?.character.actions.class.find((a) => a.name === "Ghostly Gaze")?.limitedUse?.numberUsed ?? null,
          period: "sr",
        }),
        data: {
          "duration": {
            value: 1,
            units: "minute",
          },
        },
      };
    } else {
      return null;
    }
  }

}
