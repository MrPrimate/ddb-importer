import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieDamageActivities } from "./_HitDiceSpell";
import { repeatSave } from "./_SlotFreeActivity";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: one Hit Point Die (one more per slot level above 1st) is spent with the
 * slot, and the target makes a Constitution save, one save per die size: a failure takes those
 * dice as Thunder damage and has Disadvantage on Stealth checks until a repeat save at the end of
 * one of its turns succeeds. A success takes nothing.
 */
export default class VibratingHumors extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({
        name: "Cast Spell",
        count: 1,
        type: "thunder",
        perLevel: true,
        save: "con",
        onSave: "none",
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          template: templatePatch(),
          override: true,
        }),
      }).map((activity) => ({ ...activity, build: { ...activity.build, noeffect: false } })),
      repeatSave("con", "At the end of each of the target's turns; a success ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vibrating Humors",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          description: "Your blood vibrates loudly: you have Disadvantage on Dexterity (Stealth) checks. Repeat the Constitution save at the end of each of your turns, ending the spell on a success.",
        },
        changes: [DDBEnricherData.ChangeHelper.disadvantageSkillChange("ste")],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
        // AC5e drops a Stealth Disadvantage set through the skill's roll mode (it reads that one as
        // armor's), so it gets its own flag
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("skill.ste", 20, "flags.automated-conditions-5e.check.disadvantage"),
        ],
      },
    ];
  }

}
