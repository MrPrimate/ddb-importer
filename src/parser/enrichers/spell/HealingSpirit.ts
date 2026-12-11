import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class HealingSpirit extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnStart"],
            enterOn: "movement",
            activityName: "Ongoing Heal",
            // "The spirit can't heal constructs or undead"
            excludeTypes: ["construct", "undead"],
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ongoing Heal",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activationPatch({
          type: "special",
          condition: "Moves into the spirit's space for the first time on a turn or starts its turn there (1 + spellcasting modifier uses)",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "healing", scalingMode: "whole", scalingNumber: 1 }),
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
