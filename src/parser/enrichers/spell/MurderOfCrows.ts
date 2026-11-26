import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Dexterity save blinds the creature with no set duration (DDB's effect had none either):
 * it repeats the save at the end of each of its turns (Repeat Save, and a midi OverTime), and the
 * blindness also ends when it regains Hit Points.
 */
export default class MurderOfCrows extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("dex", "The end of each of the Blinded creature's turns; a success ends the effect on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Murder of Crows: Blinded",
        statuses: ["Blinded"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Repeat the Dexterity save at the end of each of your turns, ending the effect on a success. It also ends if you regain any Hit Points.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "dex", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
