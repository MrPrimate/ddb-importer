import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, spellcastingCheck, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A creature that fails the Strength save is Restrained until the spell ends (DDB gave the condition
 * its own minute), repeating the save at the end of each of its turns. Wrest Free is the Athletics
 * check that frees an entangled object. The extra target of each higher slot is left to the table.
 */
export default class Overgrow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          override: true,
          count: "1",
          type: "creatureOrObject",
          choice: false,
          special: "A Huge or smaller creature or object not worn or carried; one more per slot level above 2nd",
          template: templatePatch(),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("str", "At the end of each of the target's turns; a success ends the Restrained condition"),
      slotFreeActivity({
        name: "Wrest Free",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("A creature tries to wrest an entangled object out of the vines"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: spellcastingCheck("str", "ath"),
        },
        overrides: { data: { sort: 11 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Overgrow: Restrained",
        statuses: ["Restrained"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Vines pin you in place. Repeat the Strength save at the end of each of your turns, ending the condition on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "str", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
