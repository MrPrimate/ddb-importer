import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Beasts that fail the Wisdom save are Charmed for the duration and follow the caster's commands;
 * on a later turn the slot-free Issue Command (a Magic action) gives a new one. Beasts that succeed
 * are Charmed only until the start of the caster's next turn.
 */
export default class CallOfTheWild extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Howl",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Issue Command",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: actionActivation("On a later turn, to the Beasts that failed the save"),
        target: SELF_TARGET,
        build: { noeffect: true },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Call of the Wild: Commanded",
        activityMatch: "Howl",
        statuses: ["Charmed"],
        options: {
          // the text's "until the start of your next turn" is the successful save's short charm
          durationSeconds: 60,
          expiry: null,
          description: "You understand the caster's commands and follow them on your next turn to the best of your ability.",
        },
      },
      {
        name: "Call of the Wild: Brief Charm",
        activityMatch: "Howl",
        onSave: true,
        statuses: ["Charmed"],
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
          description: "On a successful save: Charmed until the start of the caster's next turn, without following commands.",
        },
      },
    ];
  }

}
