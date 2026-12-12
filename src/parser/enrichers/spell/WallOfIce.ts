import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WallOfIce extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Panels",
      splitDamage: true,
      data: {
        // approximation: the frigid air sheet exists only where a panel is breached;
        // the region covers the whole wall, so the GM ignores saves at intact panels
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter"],
            activityName: "Frigid Air Save",
          }),
        ],
        img: "icons/magic/water/barrier-ice-wall-snow.webp",
        target: targetPatch({
          template: templatePatch({ count: "10", contiguous: true, type: "wall", size: "10", width: "1", height: "10", units: "ft" }),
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
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDamage: true,
          generateConsumption: true,
          generateSave: true,
          generateTarget: true,
          img: "icons/magic/water/barrier-ice-shield.webp",
          partialDamageParts: [0],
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
      slotFreeActivity({
        name: "Frigid Air Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activationPatch({ type: "special", condition: "Moving through/starting in Frigid Air" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          img: "icons/magic/water/snowflake-ice-blue-white.webp",
          partialDamageParts: [1],
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      noTemplate: true,
    };
  }

}
