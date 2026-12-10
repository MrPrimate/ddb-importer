import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

export default class SuperiorDisciplineObfuscate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "When you gain the Invisible condition; expend 1 Blood Point per creature (up to 3)",
      addItemConsume: true,
      itemConsumeTargetName: "feat:blood-potency",
      addScalingMode: "amount",
      addConsumptionScalingMax: "3",
      data: {
        target: {
          affects: {
            type: "creature",
            count: "3",
            choice: true,
          },
        },
        range: rangePatch({ units: "ft", value: "30" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Obfuscate: Shared Invisibility",
        statuses: ["Invisible"],
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
