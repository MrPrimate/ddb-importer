import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: one Hit Point Die is spent with the slot and rolled as Fire damage to a
 * willing creature, whose Poisoned condition ends (removed by hand).
 */
export default class BoilBlood extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieDamageActivities({
      name: "Fire Damage",
      count: 1,
      type: "fire",
      target: targetPatch({ type: "willing", count: "1", choice: false, special: "", template: templatePatch(), override: true }),
    });
  }

}
