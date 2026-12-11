import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * An answered challenge gives the caster +2 AC through a slot-free self activity (Challenge
 * Answered) that joins the concentration, so midi never applies the bonus to the target with the
 * Initial Save's effect. The target has Disadvantage on attacks against anyone but the caster (AC5e only: there is no native or midi
 * flag limited by target). The first time the target tries to move away on a turn it saves again
 * (Move Away Save, slot-free), and a failure drops its speed to 0 until the start of its next turn.
 * The spell ending when the caster ends a turn more than 30 feet away is left to the table.
 */
export default class InfernalChallenge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Initial Save",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Move Away Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target tries to move away from you for the first time on a turn",
        }),
        build: {
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["cha"], calculation: "spellcasting" }),
        },
      }),
      slotFreeActivity({
        name: "Challenge Answered",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target fails its save and answers your challenge",
        }),
        target: SELF_TARGET,
        build: {
          generateDamage: false,
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
        overrides: {
          data: { flags: { ddbimporter: { joinConcentration: true } } },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Infernal Challenge Issued",
        activityMatch: "Challenge Answered",
        options: {
          durationSeconds: 60,
          description: "Your challenge was answered: you have a +2 bonus to AC while it lasts.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("2", 20, "system.attributes.ac.bonus"),
        ],
      },
      {
        name: "Infernal Challenge Answered",
        activityMatch: "Initial Save",
        options: {
          durationSeconds: 60,
          description: "Disadvantage on attack rolls against creatures other than the challenger. The first time you try to move away from the challenger on a turn, make a Charisma saving throw or your speed becomes 0 until the start of your next turn.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("effectOriginTokenId !== opponentId", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
      {
        name: "No Running",
        activityMatch: "Move Away Save",
        options: {
          expiry: "targetStart",
          description: "Your speed is 0 until the start of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 50),
        ],
      },
    ];
  }

}
