import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch } from "../data/ActivityShapes";

/**
 * A failed Constitution save deals 7d6 thunder and 7d6 necrotic (DDB scaled only the thunder; both
 * grow by 1d6 per slot level above 6th) and starts the target suffocating. It repeats the save at
 * the end of each of its turns (Repeat Save, slot-free, and a midi OverTime), ending the
 * suffocation on a success. Disadvantage while holding its breath is left to the roll dialog.
 */
export default class Lungburst extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 7, denomination: 6, type: "thunder", scalingMode: "whole", scalingNumber: 1 }),
            DDBEnricherData.basicDamagePart({ number: 7, denomination: 6, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Repeat Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The end of each of the suffocating creature's turns; a success ends the suffocation",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: false,
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lungburst: Suffocating",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are suffocating. Repeat the Constitution saving throw at the end of each of your turns, ending the suffocation on a success. A greater restoration, heal or wish spell also ends it.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=con,saveRemove=true,saveMagic=true,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
