import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, specialRange } from "../data/ActivityShapes";

/**
 * Glass-Studded Armor (Lairs of Etharis, Grim Hollow Campaign Guide): DDB's Radiant resistance
 * stays; the shards' 3 Piercing damage to a melee attacker, which it avoids by attacking with
 * Disadvantage, takes no action and targets the attacker.
 */
export default class GlassStuddedArmor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Glass Shards",
      activationType: "special",
      activationCondition: "A creature makes a melee attack against you, unless it chose to make the attack with Disadvantage",
      targetType: "creature",
      noTemplate: true,
      data: {
        range: specialRange("The attacker"),
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ bonus: "3", types: ["piercing"] })] }),
      },
    };
  }

}
