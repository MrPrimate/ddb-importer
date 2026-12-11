import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, activityTarget, feetRange } from "../data/ActivityShapes";

/**
 * The cast is the dying target's Constitution save, failing which it dies (DDB applied the
 * Fatiguing option's exhaustion here). The harvest empowers the next spell cast within a minute:
 * slot-free activities give the 1d10 + modifier temporary hit points and the effects of the
 * Clumsiness, Fatiguing and Weakness options (Weakness's minimum damage is an AC5e damage
 * modifier capping each die at 1). Vampiric's healing and Withering's four extra dice
 * are added to that next spell by hand.
 */
export default class GrimHarvest extends DDBEnricherData {

  static NEXT_SPELL = "The next spell you cast within 1 minute";

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      noeffect: true,
      noTemplate: true,
      data: {
        range: feetRange("30"),
        target: activityTarget({
          type: "creature",
          count: "1",
          special: "At 0 hit points and dying",
          prompt: false,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "special", value: 1, condition: GrimHarvest.NEXT_SPELL }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, bonus: "@mod", types: ["temphp"], scalingMode: "none", scalingNumber: null }),
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
      }),
      slotFreeActivity({
        name: "Clumsiness",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: `${GrimHarvest.NEXT_SPELL}: the target is hindered for 1 minute`,
        }),
      }),
      slotFreeActivity({
        name: "Fatiguing",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: `${GrimHarvest.NEXT_SPELL}: 1d4 levels of exhaustion on a failure, 1 on a success`,
        }),
        build: {
          noeffect: true,
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        },
      }),
      slotFreeActivity({
        name: "Weakness",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: `${GrimHarvest.NEXT_SPELL}: the target's melee damage is weakened for 1 minute`,
        }),
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  static ENDING = "At the end of each of your turns, make a Constitution saving throw, ending the effect on a success.";

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Grim Harvest: Clumsiness",
        activityMatch: "Clumsiness",
        options: {
          durationSeconds: 60,
          description: `Your speed is halved, and you have Disadvantage on Dexterity checks and saving throws. ${GrimHarvest.ENDING}`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5", 20),
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("dex"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("dex"),
        ],
      },
      {
        name: "Grim Harvest: Weakness",
        activityMatch: "Weakness",
        options: {
          durationSeconds: 60,
          description: `Your melee attacks deal the minimum possible damage when they hit. ${GrimHarvest.ENDING}`,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("modifier=max1; actionType.mwak || actionType.msak", 20, "flags.automated-conditions-5e.damage.modifier"),
        ],
      },
    ];
  }

}
