import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A pacified creature can't attack, cast a spell that affects an enemy, or deal
 * damage. None of that is expressible as a change, so the effect carries the
 * restrictions as its description. The repeat save at the end of each of its turns is a slot-free
 * activity, and midi drives it through OverTime.
 */
export default class PacifyMonster extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          override: true,
          // one more creature per slot level above 4th
          count: "@item.level - 3",
          type: "creature",
          choice: false,
          special: "Creatures within 30 feet of each other",
          template: templatePatch(),
        }),
        save: activitySave({
          ability: ["wis"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({ onSave: "none" }),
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
          condition: "The end of each of the pacified creature's turns",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: false,
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Pacified",
        options: {
          description: "You can't attack, cast a spell that affects an enemy, or deal damage to another creature. You can repeat the saving throw at the end of each of your turns, ending the effect on yourself on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "label=Pacify Monster (End of Turn Save),turn=end,saveDC=@attributes.spell.dc,saveAbility=wis,savingThrow=true,saveRemove=true,killAnim=true",
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
