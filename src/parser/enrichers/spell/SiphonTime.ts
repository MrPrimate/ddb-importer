import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/**
 * DDB sent the Wisdom save with no targets or effect. Up to three creatures save or, for the
 * duration, can't take reactions and take only one of a move, an action or a bonus action on their
 * turns. An affected creature can spend its action to repeat the save (Action Save, and a midi
 * OverTime). The caster's extra action while one is affected is left to the table, as is the
 * Contamination Level the caster gains.
 */
export default class SiphonTime extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "3",
          choice: true,
          special: "",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "The affected creature spends its action; a success ends the effect on it", "Action Save"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Siphon Time: Siphoned",
        activityMatch: "Cast",
        options: {
          description: "You can't take reactions. On your turn you can move, take an action or take a bonus action, but only one of the three. As an action, repeat the Wisdom save, ending the effect on yourself on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.midiNoReactionsChange(),
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "action", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eNoReactionsChange(),
        ],
      },
    ];
  }

}
