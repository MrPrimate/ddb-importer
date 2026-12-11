import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Bow of the Eldritch Archer (The Griffon's Saddlebag: Book Two): its arrows become force projectiles
 * dealing 1d10 force instead of the arrow's damage (DDB swaps the type but keeps the shortbow's
 * d6). Once on each of your turns, an attack with it can pierce: a creature 10 feet directly behind
 * the target makes a DC 15 Dexterity save or takes 1d10 force (the parse made it an action).
 */
export default class BowOfTheEldritchArcher extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Piercing Projectile", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["force"] })],
        onSave: "none",
        condition: "Once on each of your turns when you make an attack with the bow: a creature 10 feet directly behind the original target",
        range: feetRange("10"),
        noeffect: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.denomination", 10);
      },
    };
  }

}
