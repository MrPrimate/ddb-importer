import DDBEnricherData from "../data/DDBEnricherData";
import { summonMatch } from "../data/ActivityShapes";

export default class GuardianOfFaith extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getGuardianOfFaith;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      profileKeys: this.is2014
        ? [{ count: 1, name: "GuardianOfFaith2014" }]
        : [{ count: 1, name: "GuardianOfFaith2024" }],
      summons: {
        match: summonMatch({ saves: true }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            disposition: {
              match: true,
            },
          },
        },
      },
    };
  }
}
