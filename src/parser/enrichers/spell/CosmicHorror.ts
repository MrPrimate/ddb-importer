import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/** DDB's save and Frightened are right; the Frightened creature repeats the Wisdom save at the end of each of its turns (Repeat Save, or the midi OverTime). */
export default class CosmicHorror extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "At the end of each of a Frightened creature's turns; a success ends the effect on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cosmic Horror: Frightened",
        activityMatch: "Cast",
        statuses: ["Frightened"],
        options: {
          description: "You beheld the nightmarish dimension and are Frightened. Repeat the Wisdom save at the end of each of your turns, ending the effect on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
