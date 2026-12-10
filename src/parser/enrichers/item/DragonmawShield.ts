import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dragonmaw Shield (Heliana's Guide to Monster Hunting: Part 2): Gnash, a reaction when a creature
 * misses you with a melee weapon attack, is a DC 15 Dexterity save for 1d10 fire (none on a success);
 * a nonmagical weapon's flammable parts are destroyed on a failure (by hand). The pocket-dimension
 * forge behind the maw is described.
 */
export default class DragonmawShield extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Gnash",
      activationType: "reaction",
      activationCondition: "A creature misses you with a melee weapon attack. On a failed save, a nonmagical weapon's flammable components are destroyed",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        save: { ability: ["dex"], dc: { calculation: "", formula: "15" } },
        damage: { onSave: "none", parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["fire"] })] },
        range: { value: null, units: "spec", special: "The creature that missed you", override: true },
        duration: instantDuration(),
      },
    };
  }

}
