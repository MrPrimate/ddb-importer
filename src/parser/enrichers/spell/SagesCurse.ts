import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Intelligence save curses the target with Disadvantage on Intelligence checks to learn or
 * recall information. The recall skills (Arcana, History, Nature, Religion) always roll with
 * Disadvantage; any other Intelligence check (a plain check, or Investigation) can be one too, so
 * AC5e offers it as an opt-in. The false conjecture is the GM's. The spell is instantaneous: the target repeats the save once, after
 * 10 minutes (Repeat Save), and the curse lasts until dispelled if that fails, so the effect has no
 * duration and is removed by hand.
 */
export default class SagesCurse extends DDBEnricherData {

  static RECALL_SKILLS = ["arc", "his", "nat", "rel"];

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("int", "After 10 minutes; a success ends the curse, a failure makes it last until dispelled"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sage's Curse",
        activityMatch: "Cast",
        // no duration: the curse lasts until dispelled unless the save after 10 minutes succeeds
        options: {
          durationSeconds: null,
          description: "Your mind fills with distracting minutiae: you have Disadvantage on Intelligence checks to learn or recall information, and unless such a check succeeds by 5 or more, you recall both the truth and a false conjecture of the GM's choice. After 10 minutes, repeat the Intelligence save, ending the curse on a success. On a failure, the curse lasts until dispelled.",
        },
        changes: SagesCurse.RECALL_SKILLS.map((skill) => DDBEnricherData.ChangeHelper.disadvantageSkillChange(skill)),
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `optin; name=Sage's Curse; description=An Intelligence check to learn or recall information; ability.int && !(${SagesCurse.RECALL_SKILLS.map((skill) => `skill.${skill}`).join(" || ")})`,
            20,
            "flags.automated-conditions-5e.check.disadvantage",
          ),
        ],
      },
    ];
  }

}
