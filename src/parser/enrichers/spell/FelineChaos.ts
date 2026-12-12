import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The printed spell names no area for "each target" (the DDB forums treat the wording as broken),
 * so the cast keeps a 20-foot radius within range. The cast deals no damage: a failed Dexterity save
 * applies Feline Chaos, Disadvantage on every ability check and attack roll. While it lasts, the
 * slot-free Start of Turn Damage deals 4d6 slashing (2d6 more per slot level above 5th), a creature
 * that tries to move makes the Movement Save (Constitution, 2d6 slashing and Prone on a failure),
 * and it repeats the Dexterity save at the end of each of its turns (Repeat Save, and a midi
 * OverTime), ending the spell on itself on a success.
 */
export default class FelineChaos extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Save",
      removeDamageParts: true,
      data: {
        sort: 1,
        save: activitySave({
          ability: ["dex"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({ onSave: "none", parts: [] }),
        range: rangePatch({ units: "ft", value: 120 }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft" }),
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Start of Turn Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "An affected creature starts its turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "slashing", scalingMode: "whole", scalingNumber: 2 }),
          ],
        },
        overrides: { allowCritical: false, data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Movement Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "An affected creature attempts to move",
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "none",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "slashing", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { data: { sort: 3, damage: damagePatch({ onSave: "none" }) } },
      }),
      repeatSave("dex", "The end of each of an affected creature's turns; a success ends the spell on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Feline Chaos",
        activityMatch: "Save",
        options: {
          description: "Spectral cats claw at you. You take 4d6 Slashing damage at the start of each of your turns (more from a higher slot) and have Disadvantage on ability checks and attack rolls. When you try to move, make a Constitution save or take 2d6 Slashing damage and fall Prone. At the end of each of your turns, repeat the Dexterity save, ending the spell on yourself on a success.",
        },
        // per-ability keys: dnd5e drops a mode on system.rolls.ability.check for actors (most
        // NPCs) that store no rolls.ability data
        changes: [
          ...DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange(ability.value)),
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=dex,saveRemove=true,saveMagic=true,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
      {
        name: "Feline Chaos: Prone",
        statuses: ["Prone"],
        activityMatch: "Movement Save",
        // Prone lasts until the creature stands, not for the spell's minute
        options: { durationSeconds: null },
      },
    ];
  }
}
