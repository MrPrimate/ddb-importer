import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Cinder Coat, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024 rules): the AC
 * bonus is DDB's (+1, then +2), and 3 charges regain 1d3 at dawn. When you hit a creature that isn't
 * at its hit point maximum (with any attack, then with a melee attack), a charge deals an extra 1d10
 * fire. The Player Pack's parse built that damage with no activation, the Campaign Guide's none at all.
 */
export default class CinderCoat extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    const condition = `When you hit a creature that isn't at its hit point maximum with ${this.is2014 ? "an" : "a melee"} attack`;
    return {
      name: "Cinder Strike",
      addItemConsume: true,
      // extra damage on the hit, so a critical hit doubles it
      allowCritical: true,
      activationType: "special",
      activationCondition: condition,
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        activation: { type: "special", value: null, condition, override: true },
        // the creature you hit
        range: { value: null, units: "spec", special: "", override: true },
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["fire"] })] },
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
