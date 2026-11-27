import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Wisdom save gives Disadvantage on all d20 Tests for the minute, repeating the save at
 * the end of each of its turns (Repeat Save, or the midi OverTime). Excluding creatures at higher
 * slots is the caster's choice of targets.
 */
export default class WeaveDetonation extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "At the end of each of the target's turns; a success ends the spell on it"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Weave Detonation: Unravelled Fate",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          expiry: null,
          description: "You have Disadvantage on all d20 Tests. Repeat the Wisdom save at the end of each of your turns, ending the effect on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("d20"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
