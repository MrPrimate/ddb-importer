import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/**
 * One target per slot level has Disadvantage on attack rolls and can't willingly move away from
 * the caster. It repeats the Charisma save at the end of each of its turns, with Disadvantage when
 * it can see the caster within 30 feet (the slot-free Repeat Save).
 */
export default class FreyjasAllure extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "creature", count: "@item.level", choice: false, special: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("cha", "At the end of each of the target's turns, with Disadvantage if it can see you within 30 feet; a success ends the spell on it"),
    ];
  }


  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Freyja's Allure",
        activityMatch: "Cast",
        options: {
          description: "You have Disadvantage on attack rolls and can't willingly move farther away from the caster. Repeat the Charisma save at the end of each of your turns, with Disadvantage if you can see the caster within 30 feet, ending the spell on you on a success.",
          durationSeconds: 60,
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
        ],
      },
    ];
  }

}
