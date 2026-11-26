import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * DDB made the target Invisible; it is the other way round. Every other creature is Invisible to
 * the target, which cannot sense them at all: Disadvantage on its attacks, and Advantage for
 * attackers (midi and AC5e). It repeats the Wisdom save at the end of each of its turns (Repeat
 * Save, and a midi OverTime).
 */
export default class Isolation extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "The end of each of the isolated creature's turns; a success ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Isolation: Isolated",
        options: {
          description: "All other creatures are Invisible to you, even to Blindsight, Truesight or See Invisibility, and you can't perceive them with any other sense or identify the source of an injury they cause. Repeat the Wisdom save at the end of each of your turns, ending the spell on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
