import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Caustic Rapier (Grim Hollow Campaign Guide): +2 and Immunity to Acid damage while wielded (DDB's).
 * A roll of 19 or 20 on the attack roll deals an extra 2d6 Acid damage, which dnd5e can't gate on
 * the die, so it is a damage activity of its own to roll after such an attack.
 */
export default class CausticRapier extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemProperty("Caustic Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["acid"] })],
        condition: "When you roll a 19 or 20 on your attack roll with this weapon",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: { visibility: { requireMagic: true } } as Partial<I5eActivity>,
      }),
    ];
  }

}
