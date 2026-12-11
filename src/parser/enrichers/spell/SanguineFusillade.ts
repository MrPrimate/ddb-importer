import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";
import { activityActivation } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * Grim Hollow blood magic: seven Hit Point Dice (one more per slot level above 7th) are spent with the
 * slot and rolled as Piercing damage to the target, with no save, one cast per die size. Each of the
 * seven darts (one more per slot level) is a slot-free ranged spell attack dealing one of those dice,
 * one Dart per die size, used once per dart.
 */
export default class SanguineFusillade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({ name: "Cast Spell", count: 7, type: "piercing", perLevel: true, target: TARGET }),
      ...hitDieDamageActivities({
        name: "Dart",
        count: 1,
        type: "piercing",
        spend: false,
        attack: true,
        attackData: { type: "ranged", classification: "spell" },
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A dart bursts from the target: one attack per dart, at a creature within 60 feet of it",
        }),
        target: TARGET,
      }),
    ];
  }

}
