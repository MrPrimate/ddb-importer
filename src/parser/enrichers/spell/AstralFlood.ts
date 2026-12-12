import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * The caster picks Cold or Radiant: one damage part offering both types (DDB's data has a part per
 * type, which would roll both), and one effect per type for a failed save. The Cold effect's
 * Disadvantage is for the next D20 Test only. Natively it covers attacks, checks and saves
 * (concentration and death saves included) until the caster's next turn ends; AC5e's once ends it
 * after the first such roll, and the midi-qol DAE special durations after the first attack, check,
 * skill check, save or initiative roll.
 */
export default class AstralFlood extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Save",
      data: {
        midiProperties: { chooseEffects: true },
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 4,
              denomination: 10,
              types: ["cold", "radiant"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Astral Flood: Cold",
        activityMatch: "Save",
        options: {
          expiry: "sourceEnd",
          description: "Disadvantage on the next D20 Test this creature makes before the end of the caster's next turn. Remove this effect after the first D20 Test if it remains.",
        },
        daeSpecialDurations: ["1Attack", "isCheck", "isSkill", "isSave", "isInitiative"],
        // per ability, not the actor-wide rolls.ability.check/save modes: dnd5e 6.1 loses an effect's
        // count on those when the actor stores no rolls.ability data, so the roll ignores it
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
          ...DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange(ability.value)),
          ...DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange(ability.value)),
          // these read their own roll fields, not the ability saves
          DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.DISADVANTAGE),
          DDBEnricherData.ChangeHelper.disadvantageDeathSaveChange(),
        ],
        // AC5e removes the effect after the first roll any of these applies to
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.disadvantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.check.disadvantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.save.disadvantage"),
        ],
      },
      {
        name: "Astral Flood: Radiant",
        activityMatch: "Save",
        statuses: ["Blinded"],
        options: {
          expiry: "sourceEnd",
        },
      },
    ];
  }

}
