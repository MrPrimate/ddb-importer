import DDBEnricherData from "../data/DDBEnricherData";
import { rollPatch } from "../data/ActivityShapes";

export default class RingOfTheRam extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Break Object",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateActivation: true,
          generateRoll: true,
          generateConsumption: true,
          rollOverride: rollPatch({ formula: "1d20 + @scaling * 5", name: "Strength Check" }),
        },
        overrides: {
          addScalingMode: "amount",
          addConsumptionScalingMax: "min(3, @item.uses.value)",
        },
      },
    ];
  }
}
