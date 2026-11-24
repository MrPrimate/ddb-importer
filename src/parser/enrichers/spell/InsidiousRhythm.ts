import DDBEnricherData from "../data/DDBEnricherData";

/**
 * On a failed save the target has Disadvantage on Intelligence checks and on Constitution saves to
 * keep Concentration. The repeated save at the end of each of its turns stays with the user.
 */
export default class InsidiousRhythm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Save",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Insidious Rhythm",
        activityMatch: "Save",
        options: {
          durationSeconds: 60,
          description: "Disadvantage on Intelligence checks and on Constitution saving throws to maintain Concentration. Repeat the Wisdom save at the end of each turn, ending the effect on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("int"),
          DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.DISADVANTAGE),
        ],
      },
    ];
  }

}
