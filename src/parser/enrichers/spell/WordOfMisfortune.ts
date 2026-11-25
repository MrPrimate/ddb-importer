import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The target's next saving throw within the duration subtracts 1d4, and then the spell ends, as
 * Mind Sliver's penalty: with AC5e a `once` bonus deletes the effect when used, otherwise the save
 * bonus is removed by DAE after the save, or by hand.
 */
export default class WordOfMisfortune extends DDBEnricherData {

  static DESCRIPTION = "Subtract 1d4 from your next saving throw within the duration, which ends the spell.";

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "creature", choice: false, special: "" },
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
        name: "Word of Misfortune",
        activityMatch: "Cast",
        ac5eOnly: true,
        options: { description: WordOfMisfortune.DESCRIPTION },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("bonus=-1d4; once", 20, "flags.automated-conditions-5e.save.bonus"),
        ],
      },
      {
        name: "Word of Misfortune",
        activityMatch: "Cast",
        ac5eNever: true,
        options: { description: WordOfMisfortune.DESCRIPTION },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("-1d4", 20, "system.rolls.ability.save.bonus"),
        ],
        daeSpecialDurations: ["isSave"],
      },
    ];
  }

}
