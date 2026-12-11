import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * A failed Strength save traps the creature in a bone maiden: Restrained and Incapacitated with
 * Total Cover (text), one effect. DDB dealt the damage at the cast; the 3d6 Piercing (+1d6 per slot
 * level above 4th) comes at the start of each of its turns, the slot-free Bone Spikes (and a midi
 * OverTime). It repeats the save at the end of each of its turns (Repeat Save, or the OverTime).
 * The maiden's AC, Hit Points and damage traits are text.
 */
export default class MaidenOfBones extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bone Spikes",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the trapped creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("str", "At the end of each of the trapped creature's turns; a success frees it and ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Maiden of Bones: Trapped",
        activityMatch: "Cast",
        statuses: ["Restrained", "Incapacitated"],
        options: {
          description: "You are trapped in an iron maiden of bone: Restrained and Incapacitated, behind Total Cover, and unharmed by attacks or effects from outside. You take Piercing damage at the start of each of your turns, and repeat the Strength save at the end of each, escaping and ending the spell on a success. The maiden has AC 10 + the caster's spellcasting modifier, 80 Hit Points (20 more per slot level above 4th), Immunity to Psychic and Poison damage and Vulnerability to Bludgeoning; destroying it frees you.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `turn=start,label=${this.data.name} (Start of Turn),damageRoll=(@spellLevel - 1)d6,damageType=piercing,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "str", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
