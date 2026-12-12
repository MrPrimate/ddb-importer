import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, castSpellPatch, itemUsesTarget, spellSlotTarget } from "../../data/ActivityShapes";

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
            spell: castSpellPatch({ spellbook: false }),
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
            consumptionOverride: activityConsumption({
              targets: [itemUsesTarget(-1), spellSlotTarget("3", "1", { scalingMode: "level" })],
              scaling: "7",
            }),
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
