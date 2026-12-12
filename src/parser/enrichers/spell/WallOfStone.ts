import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WallOfStone extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Square Panels",
      data: {
        // the spell data carries no save; a creature the wall would enclose saves to escape
        save: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        target: targetPatch({
          template: templatePatch({ count: "10", contiguous: true, type: "wall", size: "10", width: "0.5", height: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Place Long Panels",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDamage: false,
          generateConsumption: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateTarget: true,
          targetOverride: targetPatch({
            override: true,
            template: templatePatch({
              count: "10",
              contiguous: true,
              type: "wall",
              size: "20",
              width: "0.25",
              height: "10",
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
