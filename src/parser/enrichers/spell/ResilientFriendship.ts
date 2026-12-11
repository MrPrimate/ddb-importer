import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The cast gives the target the Help action's benefit until the start of the caster's next turn;
 * AC5e's "once" removes the advantage after the first d20 roll it applies to. If the helped task succeeds, the caster gains temporary hit points whose die grows
 * with the cantrip tier (d4, d6 at 5th level, d8 at 11th, d10 at 17th); DDB scaled the dice count
 * instead. `@scaling.increase` is the cantrip tier for a cantrip.
 */
export default class ResilientFriendship extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Help",
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The helped creature succeeds by the start of your next turn",
        }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({
            type: "temphp",
            customFormula: "1d(4 + 2 * @scaling.increase)",
            scalingMode: "none",
            scalingNumber: null,
          }),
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
        name: "Resilient Friendship: Help",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.UTILITY],
        options: {
          expiry: "sourceStart",
          description: "Advantage on the next ability check or attack roll before the start of the caster's next turn (the benefit of the Help action). If you succeed at the task, the caster gains temporary hit points.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once", 20, "flags.automated-conditions-5e.d20.advantage"),
        ],
      },
    ];
  }

}
