import DDBEnricherData from "../data/DDBEnricherData";

/**
 * One target, plus one per slot level above 2nd. A failed save gives Disadvantage on Charisma
 * checks; the indifference of those it speaks to, and the new save after a successful Charisma
 * check, are text.
 */
export default class UglyDuckling extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "@item.level - 1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ugly Duckling",
        activityMatch: "Cast",
        options: {
          description: "Disadvantage on Charisma checks, and anyone you speak to is indifferent to you. After you succeed on a Charisma check, repeat the saving throw, ending the effect on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("cha"),
        ],
      },
    ];
  }

}
