import DDBEnricherData from "../../data/DDBEnricherData";
import { itemUsesTarget } from "../../data/ActivityShapes";

export default class BloodyExit extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        action: { name: "Bloody Mist", type: "class" },
        overrides: {
          addItemConsume: true,
          itemConsumeTargetName: "Stolen Power",
          itemConsumeValue: "5",
          additionalConsumptionTargets: [
            itemUsesTarget(),
          ],
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
    };
  }

}
