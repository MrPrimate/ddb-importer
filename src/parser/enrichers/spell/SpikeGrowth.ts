import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class SpikeGrowth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["plants"] }),
          DDBEnricherData.BehaviorHelper.activity({
            // an entering movement also has a move-within segment, so move-in would card it twice
            events: ["tokenMoveWithin"],
            activityName: "Movement Damage",
            oncePerTurn: false,
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Movement Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activationPatch({
          type: "special",
          condition: "Moves 5 feet in the area (2d4 per 5 feet moved)",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 2, denomination: 4, type: "piercing", scalingMode: "none", scalingNumber: null,
            }),
          ],
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
          },
        },
      }),
    ];
  }

}
