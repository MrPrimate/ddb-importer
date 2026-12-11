import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The creature carrying the charmed object has Advantage on D20 Tests, and the caster has
 * Disadvantage on them. The caster's half is the slot-free Luck Given, a self activity that joins
 * the concentration, so midi never gives the carrier both. Moving the effect when the object
 * changes hands is done by hand.
 */
export default class LuckyCharm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Infuse Charm",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Another creature carrying the object",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Luck Given",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "When you cast the spell" }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
        overrides: {
          data: {
            sort: 2,
            flags: { ddbimporter: { joinConcentration: true } },
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lucky Charm: Lucky",
        activityMatch: "Infuse Charm",
        options: {
          description: "While you carry the charmed object, you have Advantage on D20 Tests.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("d20"),
        ],
      },
      {
        name: "Lucky Charm: Luck Given",
        activityMatch: "Luck Given",
        options: {
          durationSeconds: 3600,
          description: "While another creature carries your charmed object, you have Disadvantage on D20 Tests.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("d20"),
        ],
      },
    ];
  }

}
