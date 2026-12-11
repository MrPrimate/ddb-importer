import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class Tireless extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      { action: { name: "Temporary Hit Points", type: "class" } },
      {
        init: {
          name: "Reduce Exhaustion",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
        },
        overrides: {
          targetType: "self",
          activationType: "shortRest",
          activationCondition: "When you finish a short rest",
          addActivityConsume: true,
          additionalConsumptionTargets: [
            {
              type: "attribute",
              value: "1",
              target: "attributes.exhaustion",
              scaling: {
                mode: "",
                formula: "",
              },
            },
          ],
          data: {
            uses: limitedUses({
              max: "1",
              spent: null,
              period: "sr",
              override: true,
            }),
          },
        },
      },
    ];
  }
}
