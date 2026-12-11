import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses, usesPatch } from "../../data/ActivityShapes";

export default class AnimatingPerformance extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      id: "summonDanciItem1",
      name: "Summon Dancing Item",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      activationType: "action",
      addActivityConsume: true,
      data: {
        uses: limitedUses({
          max: "1",
          spent: null,
          period: "lr",
          override: true,
        }),
        creatureSizes: ["med", "lg"],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Restore Dancing Item With Spell Slot",
          type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
        },
        build: {
        },
        overrides: {
          activationType: "action",
          data: {
            activity: {
              id: "summonDanciItem1",
            },
            consumption: {
              targets: [
                {
                  type: "spellSlots",
                  value: "1",
                  target: "3",
                  scaling: { mode: "level", formula: "" },
                },
              ],
              scaling: {
                allowed: true,
                max: "",
              },
              spellSlot: true,
            },
            uses: usesPatch({ spent: null, max: "" }),
            midiProperties: {
              confirmTargets: "default",
            },
          },
        },
      },
    ];
  }

  override get parseAllChoiceFeatures(): boolean {
    return true;
  }

}
