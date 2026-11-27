import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieCastActivities, hitDieDamageActivities } from "./_HitDiceSpell";

/**
 * Grim Hollow blood magic: the rune is cast by spending one Hit Point Die (one more per slot level),
 * and the once-per-turn Radiant damage against Undead rolls those dice. Casting and the damage are
 * separate activities because the damage repeats for the duration; the damage spends nothing and
 * starts no concentration of its own.
 */
export default class BloodbaneRune extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({
        count: 1,
        perLevel: true,
        target: { override: true, affects: { count: "1", type: "object", choice: false, special: "A weapon of your choice" }, template: {} },
      }),
      ...hitDieDamageActivities({
        name: "Radiant Damage",
        count: 1,
        type: "radiant",
        perLevel: true,
        spend: false,
        allowCritical: true,
        activation: { type: "special", value: 1, condition: "Once per turn, you damage an Undead creature with the runed weapon" },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "The Undead creature" }, template: {} },
      }),
    ];
  }

}
