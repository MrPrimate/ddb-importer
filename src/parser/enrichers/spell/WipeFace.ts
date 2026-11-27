import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * There is no save to resist: the target is Blinded, Incapacitated and suffocating, and makes a
 * Constitution save at the end of each of its turns to end the spell. One effect carries both
 * conditions (DDB split them). Heal, Remove Curse and the Slashing airway are by hand.
 */
export default class WipeFace extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("con", "At the end of each of the target's turns; a success ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wipe Face: Sealed Face",
        statuses: ["Blinded", "Incapacitated"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your face is smooth skin: you are Blinded and Incapacitated and begin suffocating. Repeat the Constitution save at the end of each of your turns, ending the spell on a success. Heal ends the spell, Remove Curse suppresses it for 1d6 rounds, and 15 Slashing damage to you opens an airway until the start of the caster's next turn.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
