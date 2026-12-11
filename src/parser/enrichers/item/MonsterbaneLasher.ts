import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration, limitedUses, specialRange } from "../data/ActivityShapes";

/**
 * Monsterbane Lasher (The Griffon's Saddlebag: Book One): a +1 whip dealing an extra 1d4 Slashing
 * damage on every hit (DDB's attack). On a melee hit you can channel any of its seven runes, each
 * adding 2d4 damage of its type once per dawn (one damage activity per rune, each with its own use, in
 * place of DDB's single restricted attack).
 */
export default class MonsterbaneLasher extends WeaponProperties {

  static RUNES = ["acid", "cold", "fire", "lightning", "poison", "radiant", "thunder"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return MonsterbaneLasher.RUNES.map((type) => offMidiHitPath(itemProperty(
      `${type.charAt(0).toUpperCase()}${type.slice(1)} Rune`,
      DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      {
        condition: "You hit a creature with a melee attack roll using the whip and channel this rune (several runes can be channeled on one hit)",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type })],
        range: specialRange("The creature hit"),
        uses: limitedUses({ max: "1", period: "dawn" }),
        data: { duration: instantDuration() },
      },
    )));
  }

}
