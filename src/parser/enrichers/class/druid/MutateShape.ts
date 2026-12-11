import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, itemUsesTarget, spellSlotTarget } from "../../data/ActivityShapes";

export default class MutateShape extends DDBEnricherData {

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const results: IDDBAdditionalActivity[] = [
      {
        init: {
          name: "Clear Mutation Point",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          consumptionOverride: activityConsumption({ targets: [itemUsesTarget("@item.uses.value")] }),
        },
        overrides: {
          activationType: "special",
        },
      },
      {
        init: {
          name: "Spend Spell Slot to Gain Mutation Points",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          consumptionOverride: activityConsumption({
            targets: [
              itemUsesTarget("-1", "", { scalingMode: "amount", scalingFormula: "-1" }),
              spellSlotTarget("1", "1", { scalingMode: "level" }),
            ],
            scaling: "9",
          }),
        },
        overrides: {
          activationType: "bonus",
        },
      },
    ];
    return results;
  }

  override get override(): IDDBOverrideData {
    const action = this.ddbParser.ddbData?.character.actions["class"]
      .find((a) => a.name.includes(": Mutation Points"));

    const uses = this._getUsesWithSpent({
      type: "class",
      name: ": Mutation Points",
      max: `${action?.limitedUse?.maxUses ?? "9"}`,
      period: "lr",
      includesName: true,
    });

    return {
      data: {
        system: {
          uses,
        },
      },
    };
  }

}
