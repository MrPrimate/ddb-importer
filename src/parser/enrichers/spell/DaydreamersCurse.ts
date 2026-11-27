import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Wisdom save curses the target with Disadvantage on Insight and Perception checks. The
 * spell is instantaneous: the target repeats the save once, after 10 minutes (Repeat Save), and the
 * curse lasts until dispelled if that fails, so the effect has no duration and is removed by hand.
 */
export default class DaydreamersCurse extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "After 10 minutes; a success ends the curse, a failure makes it last until dispelled"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Daydreamer's Curse",
        activityMatch: "Cast",
        // no duration: the curse lasts until dispelled unless the save after 10 minutes succeeds
        options: {
          durationSeconds: null,
          description: "You are distracted and can't focus on tasks that demand insight or discernment: you have Disadvantage on Wisdom (Insight) and Wisdom (Perception) checks. After 10 minutes, repeat the Wisdom save, ending the curse on a success. On a failure, the curse lasts until dispelled.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("ins"),
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("prc"),
        ],
      },
    ];
  }

}
