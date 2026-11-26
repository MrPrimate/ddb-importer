import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Wisdom save frightens the target for the duration, a success only until the end of its
 * next turn. A Frightened target repeats the save at the end of each of its turns (Repeat Save, and
 * a midi OverTime on the long fear).
 */
export default class ChorusOfTheLost extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "The end of each of the Frightened creature's turns; a success ends the spell on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chorus of the Lost: Frightened",
        statuses: ["Frightened"],
        options: {
          // the text's "until the end of its next turn" is the successful save's short fear
          durationSeconds: 60,
          expiry: null,
          description: "Repeat the Wisdom save at the end of each of your turns, ending the spell on yourself on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
      {
        name: "Chorus of the Lost: Short Fear",
        onSave: true,
        statuses: ["Frightened"],
        options: {
          durationSeconds: null,
          expiry: "targetEnd",
        },
      },
    ];
  }

}
