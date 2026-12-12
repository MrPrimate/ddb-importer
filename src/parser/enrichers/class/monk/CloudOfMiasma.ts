import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Pestilent Haze Tolling Censer: a 20-foot emanation of chosen creatures makes a Constitution save
 * against your Monk save DC, taking two Martial Arts dice of Necrotic and the Miasmic Plague curse on
 * a failure, half damage on a success. DDB's action keeps its Ki / Focus cost.
 */
export default class CloudOfMiasma extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          choice: true,
          template: templatePatch({ contiguous: false, type: "radius", size: "20", units: "ft" }),
          override: true,
        }),
        save: activitySave({
          ability: ["con"],
          calculation: "wis",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ customFormula: `2d@scale.${this.classIdentifier("Monk")}.die.faces`, types: ["necrotic"] }),
          ],
        }),
      },
    };
  }

}
