import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Each creature in the Line makes a Dexterity save against force damage equal to the triggering
 * weapon's damage, half on a success. The spell cannot know the weapon, so the save rolls 0 plus
 * 1d8 for each slot level above 1st, with the weapon's damage entered as the situational bonus.
 * The Line runs to the weapon's normal range, which no template size can follow, so the targets
 * are picked by hand.
 */
export default class PerforatingShot extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Save",
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature in a 5-foot-wide Line out to the weapon's normal range, including the attack's target",
          override: true,
        }),
        save: activitySave({
          ability: ["dex"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["force"], scalingMode: "whole", scalingNumber: null, scalingFormula: "1d8" }),
          ],
        }),
      },
    };
  }

}
