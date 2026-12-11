import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { activitySave, targetPatch } from "../data/ActivityShapes";

const RANGE: I5eActivityRange = { override: true, value: null, units: "spec", special: "A creature you are familiar with on the same plane of existence" };

/**
 * DDB made this a utility with no save or range. A familiar creature on the same plane makes a
 * Wisdom save or is cursed: Disadvantage on D20 Tests. The first time it fails a D20 Test during a
 * turn it repeats the save with neither Advantage nor Disadvantage (picked in the roll dialog),
 * ending the spell on a success. The 24-hour ritual immunity is left to the table.
 */
export default class CursedCacophony extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        range: RANGE,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          override: true,
        }),
        save: activitySave({
          ability: ["wis"],
          calculation: "spellcasting",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "The first time the target fails a D20 Test during a turn, rolled with neither Advantage nor Disadvantage; a success ends the spell"),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          range: RANGE,
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cursed Cacophony: Cursed",
        activityMatch: "Cast",
        options: {
          // the text's 24 hours is the ritual immunity, not the curse
          durationSeconds: 600,
          description: "You hear haunting, discordant music and have Disadvantage on D20 Tests. The first time you fail a D20 Test during a turn, repeat the Wisdom save with neither Advantage nor Disadvantage, ending the spell on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("d20"),
        ],
      },
    ];
  }

}
