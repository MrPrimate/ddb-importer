import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow Shadowsteel Master, the "Necrotic Weapon" DDB action: once on each of your turns, an
 * extra 2d8 Necrotic on a hit with your Shadowsteel Focus weapon. The +2 belongs on that weapon.
 */
export default class NecroticWeapon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Once on each of your turns, you hit a creature with your Shadowsteel Focus weapon",
      targetType: "creature",
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["necrotic"] })],
        }),
      },
    };
  }

}
