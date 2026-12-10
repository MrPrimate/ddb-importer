import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class TentacleOfTheDeepsSummon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getTentacleOfTheDeeps;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      profileKeys: [
        { count: 1, name: "TentacleOfTheDeeps" },
      ],
      targetType: "self",
      activationType: "bonus",
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
        creatureSizes: ["med"],
      },
    };
  }

}
