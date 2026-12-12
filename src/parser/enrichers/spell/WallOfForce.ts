import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WallOfForce extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Panels",
      data: {
        img: "icons/magic/water/barrier-ice-wall-snow.webp",
        target: targetPatch({
          template: templatePatch({ count: "10", contiguous: true, type: "wall", size: "10", width: "0.02", height: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Create Dome/Globe",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDamage: true,
          generateConsumption: true,
          generateSave: true,
          generateTarget: true,
          targetOverride: targetPatch({
            override: true,
            template: templatePatch({
              count: "1",
              contiguous: false,
              type: "sphere",
              size: "10",
              units: "ft",
            }),
          }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      noTemplate: true,
    };
  }

}
