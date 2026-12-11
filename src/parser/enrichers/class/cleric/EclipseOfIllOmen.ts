import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class EclipseOfIllOmen extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "bonus",
      data: {
        target: targetPatch({
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "60", width: "", height: "", units: "ft" }),
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eclipse of Ill Omen",
        options: {
          durationSeconds: 60,
          description: "Reddish dim light in a 60-ft radius; creatures of your choice in the area make saving throws with disadvantage. Concentration, up to 1 minute.",
        },
      },
      {
        name: "Cursed by Ill Omen",
        statuses: ["Cursed"],
        options: {
          durationSeconds: 60,
          description: "Speed halved and can't regain hit points until the eclipse ends.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5", 50),
        ],
      },
    ];
  }

}
