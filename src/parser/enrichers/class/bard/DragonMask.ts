import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

/** College of Masks persona: a bonus action and a Bardic Inspiration die exhale a 15-foot cone of fire, two rolls of the die (Dexterity save, half). */
export default class DragonMask extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "bardic-inspiration",
      rangeSelf: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "cone", size: "15", units: "ft" }),
          override: true,
        }),
        save: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ customFormula: `2d@scale.${this.classIdentifier("Bard")}.inspiration.faces`, types: ["fire"] })],
        }),
      },
    };
  }

}
