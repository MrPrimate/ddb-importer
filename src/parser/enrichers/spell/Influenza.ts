import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll, activitySave } from "../data/ActivityShapes";

/**
 * Cast is DDB's Dexterity save (3d6 poison, half on a success, Poisoned for the duration on a
 * failure). A poisoned creature repeats a Constitution save at the end of each of its turns (Repeat
 * Save, or the effect's midi OverTime) and rolls the slot-free Coughing Roll at the start of each
 * turn: on 3 or lower (1 higher per slot level above 3rd) Coughing Fit leaves it Incapacitated until
 * the start of its next turn, and each creature within 5 feet makes the slot-free Spread save or is
 * poisoned the same way.
 */
export default class Influenza extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Coughing Roll",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of a poisoned creature's turns; a coughing fit on 3 or lower, 1 higher per slot level above 3rd",
        }),
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d12", name: "Coughing Fit Check" }),
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Coughing Fit",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "The Coughing Roll is low enough" }),
        build: { generateDamage: false },
        overrides: { data: { sort: 3, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      slotFreeActivity({
        name: "Spread",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Each creature within 5 feet of a creature that has a coughing fit",
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        // the spread poisoning lasts the spell's duration, so it ends with its concentration
        overrides: { data: { sort: 4, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      repeatSave("con", "At the end of each of a poisoned creature's turns; a success ends the effect on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Influenza: Poisoned",
        activitiesMatch: ["Cast", "Spread"],
        statuses: ["Poisoned"],
        options: {
          expiry: null,
          description: "You are Poisoned for the duration. Roll a d12 at the start of each of your turns: on a 3 or lower (1 higher per slot level above 3rd) you have a coughing fit and are Incapacitated until the start of your next turn, and each creature within 5 feet of you must succeed on a Constitution saving throw or be poisoned in this way too. Repeat the Constitution save at the end of each of your turns, ending the effect on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
      {
        name: "Influenza: Coughing Fit",
        activityMatch: "Coughing Fit",
        statuses: ["Incapacitated"],
        options: {
          expiry: "targetStart",
          description: "You are racked by a coughing fit and Incapacitated until the start of your next turn.",
        },
      },
    ];
  }

}
