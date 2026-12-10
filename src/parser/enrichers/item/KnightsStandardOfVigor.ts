import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemHeal, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Knight's Standard of Vigor (The Griffon's Saddlebag: Book One): a +1 pike (DDB's). You and allies
 * within 10 feet add their Proficiency Bonus to saves to avoid or end the Poisoned condition (text: no
 * effect can tell what a save is against). When such an ally regains Hit Points from a spell or potion
 * in combat, a Reaction gives it 1d6 + 2 more (Vigorous Rally).
 */
export default class KnightsStandardOfVigor extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemHeal("Vigorous Rally", DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "2", types: ["healing"] }), {
        activationType: "reaction",
        condition: "An ally within 10 feet of you regains Hit Points from a spell or potion while in combat",
        range: { value: "10", units: "ft" },
        data: { duration: instantDuration() },
      })),
    ];
  }

}
