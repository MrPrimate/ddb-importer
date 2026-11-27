import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/** A failed Wisdom save makes the creature Frenzied (a marker), repeating the save at the end of each of its turns (Repeat Save, or the midi OverTime). */
export default class Frenzy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "At the end of each of a Frenzied creature's turns; a success ends the condition on it"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frenzy: Frenzied",
        activityMatch: "Cast",
        options: {
          description: "You are Frenzied: every creature you can see is your enemy. You choose the targets of your attacks, spells and abilities at random among the creatures you can see within range, and you must make an Opportunity Attack whenever a creature provokes one. Repeat the Wisdom save at the end of each of your turns, ending the condition on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
