import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Charisma save curses the target with Disadvantage on Charisma checks; the worsened NPC
 * attitudes are left to the text. The spell is instantaneous: the target repeats the save once,
 * after 10 minutes (Repeat Save), and the curse lasts until dispelled if that fails, so the effect
 * has no duration and is removed by hand.
 */
export default class OutcastsCurse extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("cha", "After 10 minutes; a success ends the curse, a failure makes it last until dispelled"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Outcast's Curse",
        activityMatch: "Cast",
        // no duration: the curse lasts until dispelled unless the save after 10 minutes succeeds
        options: {
          durationSeconds: null,
          description: "You adopt abrasive and off-putting behaviors: you have Disadvantage on Charisma checks, and the attitude of any unfamiliar NPC you meet is worsened by one step. After 10 minutes, repeat the Charisma save, ending the curse on a success. On a failure, the curse lasts until dispelled.",
        },
        // a per-ability key: dnd5e drops a mode on system.rolls.ability.check for actors (most
        // NPCs) that store no rolls.ability data
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("cha"),
        ],
      },
    ];
  }

}
