import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

export default class Pyrotechnics extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Fireworks",
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Smoke",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDamage: false,
          generateConsumption: false,
          noeffect: true,
          generateTarget: true,
          targetOverride: targetPatch({
            type: "creature",
            template: templatePatch({ contiguous: false, type: "radius", size: "20", units: "ft" }),
          }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        statuses: ["Blinded"],
        activityMatch: "Fireworks",
      },
    ];
  }

}
