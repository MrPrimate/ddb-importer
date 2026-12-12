import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Infernal Bulwark's Vengeful Surge (DDB's action): a Reaction when a creature you can see within 60
 * feet forces you to make a saving throw and you succeed, dealing it 1d10 Fire damage. DDB's dice
 * carry no damage type and its uses (Proficiency Bonus, Long Rest) stay on the feat.
 */
export default class VengefulSurge extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You succeed on a saving throw a creature you can see within 60 feet forced you to make",
      targetType: "creature",
      targetCount: "1",
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["fire"] })],
        }),
      },
    };
  }

}
