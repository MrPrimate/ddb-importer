import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation } from "../../data/ActivityShapes";

export default class MantleOfMajesty extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate Mantle of Majesty",
      addItemConsume: true,
      activationType: "bonus",
      data: {
        duration: {
          "concentration": true,
          "override": true,
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const results = [
      {
        init: {
          name: "Cast Command",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          noConsumeTargets: true,
          addSpellUuid: "Command",
          activationType: "bonus",
          data: {
            // the mantle holds the concentration: a duration override would make dnd5e add it to Command
            spell: {
              spellbook: false,
            },
          },
        },
      },

    ] as IDDBAdditionalActivity[];

    if (this.is2024) {
      results.push(
        {
          init: {
            name: "Spend Spell Slot to Restore Use",
            type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          },
          build: {
            generateConsumption: true,
            generateTarget: true,
            generateActivation: true,
            generateUtility: true,
            activationOverride: activityActivation({
              type: "none",
            }),
            consumptionOverride: {
              scaling: { allowed: true, max: "7" },
              targets: [
                {
                  type: "itemUses",
                  target: "",
                  value: -1,
                  scaling: { mode: "", formula: "" },
                },
                {
                  type: "spellSlots",
                  value: "1",
                  target: "3",
                  scaling: { mode: "level", formula: "" },
                },
              ],
            },
          },
        } as IDDBAdditionalActivity,
      );
    }
    return results;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mantle of Majesty",
        activityMatch: "Activate Mantle of Majesty",
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Mantle of Majesty",
      max: "1",
      period: "lr",
    });
    return {
      data: {
        system: {
          uses,
        },
      },
    };
  }

}
