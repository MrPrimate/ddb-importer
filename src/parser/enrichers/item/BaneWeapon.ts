import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Bane weapons (Exploring Eberron), every weapon record and DDB's "Bane Weapon" root. DDB's +1 and
 * its 4 charges (1d4 at dawn) stand. Bane spends a charge on a hit against the creature type chosen
 * at the last Long Rest for 2d6 extra damage of the weapon's own type, which DDB parsed as an untyped
 * "Restriction:" attack. The root record has no damage type, so its Bane offers the three physical
 * types.
 */
export default class BaneWeapon extends WeaponProperties {

  get damageTypes(): string[] {
    const type = ((this.ddbParser as DDBItem | undefined)?.ddbDefinition?.damageType ?? "").toLowerCase();
    return type ? [type] : ["bludgeoning", "piercing", "slashing"];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Bane", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: this.damageTypes })],
        condition: "You hit a creature of the type you chose when you last finished a Long Rest (Aberration, Beast, Celestial, Dragon, Fiend, Giant or Undead)",
        charges: "1",
        range: specialRange("The creature hit"),
        noeffect: true,
      }),
    ];
  }

}
