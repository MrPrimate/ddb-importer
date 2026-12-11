import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * A hit drains the target until the end of its next turn: no reactions (midi's noReaction flag or
 * AC5e's failed reaction use; natively a reminder) and 15 feet less speed. The caster's matching
 * +15 feet comes from the slot-free Bolstered Metabolism self activity. It also lasts until the end
 * of the drained creature's next turn, which no expiry on the caster's own effect can name (a turn
 * edge of the caster is early or late depending on when the spell was cast, such as through War
 * Caster on another creature's turn), so it has no timer and is removed with Drained by hand.
 */
export default class Endoleech extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bolstered Metabolism",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "The attack hits" }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateDamage: false,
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
        name: "Endoleech: Drained",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
        options: {
          expiry: "targetEnd",
          description: "You can't take reactions and your speed is reduced by 15 feet until the end of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("-15"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.midiNoReactionsChange(),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eNoReactionsChange(),
        ],
      },
      {
        name: "Endoleech: Bolstered Metabolism",
        activityMatch: "Bolstered Metabolism",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your speed is increased by 15 feet until the end of the drained creature's next turn: remove this when its Drained effect ends.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("15"),
        ],
      },
    ];
  }

}
