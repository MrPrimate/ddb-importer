import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieCastActivities, hitDieDamageActivities } from "./_HitDiceSpell";
import { actionActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: three Hit Point Dice (one more per slot level above 3rd) are spent with the
 * slot to make the poppet, one cast per die size. Detonating it is a slot-free Magic action: each
 * creature in the 30-foot Sphere makes a Dexterity save against those dice as Necrotic damage, half
 * on a success, one Detonate per die size; the spell then ends. The poppet itself (AC 10 + Proficiency
 * Bonus + spellcasting modifier, 30 Hit Points, moved as a Bonus Action) and the longer duration of
 * higher slots are by hand.
 */
export default class SanguinePoppet extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({
        count: 3,
        perLevel: true,
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "The spell's material component",
          template: templatePatch(),
          override: true,
        }),
      }),
      ...hitDieDamageActivities({
        name: "Detonate",
        count: 3,
        type: "necrotic",
        perLevel: true,
        spend: false,
        save: "dex",
        activation: actionActivation("Magic action while the spell lasts; the spell ends"),
      }),
    ];
  }

}
