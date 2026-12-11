import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { reactionActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A failed Charisma save dooms the target. When it takes damage from an attack, the caster can use
 * a Reaction to make the attack's damage dice count as their highest numbers (the slot-free Maximize
 * Damage, a reminder: no key maximises another roller's dice). The target repeats the save at the
 * end of each of its turns, ending the spell on itself on a success (Repeat Save, and a midi
 * OverTime on the effect).
 */
export default class Doom extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Maximize Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: reactionActivation("The doomed creature takes damage from an attack: use the highest number on each damage die instead of rolling"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The doomed creature",
          template: templatePatch(),
          override: true,
        }),
        build: { noeffect: true },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("cha", "The end of each of the doomed creature's turns; a success ends the spell on it"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Doom",
        activityMatch: "Cast",
        options: {
          description: "When you take damage from an attack, the caster can take a Reaction to use the highest number possible for each of the attack's damage dice. At the end of each of your turns, repeat the Charisma save, ending the spell on yourself on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=cha,saveRemove=true,saveMagic=true,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
