import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityTarget } from "../data/ActivityShapes";

/**
 * Two targets, four with a 9th-level slot. A failed save compels a target to attack the other, a
 * tracker with no condition (DDB applied Stunned, which is the caster's backlash). A target that
 * cannot see the other saves again at the end of its turn, and once every target has saved the
 * caster is Stunned until the end of their next turn: both are slot-free activities.
 */
export default class DoomOfFalseFriends extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: activityTarget({
          type: "creature",
          count: "2 + (2 * floor(@item.level / 9))",
          special: "Can hear and see you",
          prompt: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("cha", "At the end of each turn that a target cannot see the other target; success ends the compulsion", "Repeat Save", null),
      slotFreeActivity({
        name: "Backlash",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Once all the spell's targets succeed on their saves",
        }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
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
        name: "Doom of False Friends",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "You must use your movement and action to move toward and attack the other target of the spell, and to find it if it moves out of range. At the end of each turn that you cannot see that target, you can repeat the saving throw, ending the compulsion on a success.",
        },
      },
      {
        name: "Doom of False Friends: Stunned",
        activityMatch: "Backlash",
        statuses: ["Stunned"],
        options: {
          expiry: "sourceEnd",
          description: "Stunned until the end of your next turn.",
        },
      },
    ];
  }

}
