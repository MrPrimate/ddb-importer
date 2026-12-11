import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll } from "../data/ActivityShapes";

/**
 * No save: each creature in the sphere with fewer hit points than the caster (and able to be
 * charmed) dances, with halved movement, no reactions and one attack per turn. DDB applied
 * Exhaustion, which is the price of stopping: at the start of its turn a dancer can take 1d4
 * levels to end the spell on itself, rolled by a slot-free utility.
 */
export default class LeilochsArduousShuffle extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Stop Dancing",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A dancer at the start of its turn takes 1d4 levels of exhaustion to end the spell on itself",
        }),
        build: { noeffect: true },
        overrides: {
          data: {
            roll: activityRoll({ formula: "1d4", name: "Levels of Exhaustion" }),
          },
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
        name: "Leiloch's Arduous Shuffle",
        activityMatch: "Cast",
        options: {
          description: "You dance a swaying shuffle-step: your movement is halved, you can't take reactions, and you can make only one weapon or spell attack on your turn. At the start of your turn you can take 1d4 levels of exhaustion to end the effect on yourself; levels gained this way are all removed when you finish a short rest.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5", 20),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.midiNoReactionsChange(),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eNoReactionsChange(),
        ],
      },
    ];
  }

}
