import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Knight's Standard of Virtue (The Griffon's Saddlebag: Book One): a +1 glaive (DDB's). You and allies
 * within 10 feet add their Proficiency Bonus to saves to avoid or end the Charmed condition (text).
 * When an ally you can see within 10 feet takes damage, a Reaction reduces it by 5 (Shield an Ally)
 * and you take that much Force damage (Virtue's Burden, the amount entered as the situational bonus, in
 * place of DDB's restricted attack).
 */
export default class KnightsStandardOfVirtue extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature("Shield an Ally", {
        activationType: "reaction",
        condition: "An ally you can see within 10 feet of you takes damage: reduce it by 5, and take that much Force damage yourself (Virtue's Burden)",
        range: { value: "10", units: "ft" },
        targetCreature: true,
      })),
      offMidiHitPath(itemProperty("Virtue's Burden", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "After Shield an Ally: Force damage equal to the damage you reduced, 5 or the ally's damage if less, entered as the situational bonus",
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["force"] })],
        selfTarget: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

}
