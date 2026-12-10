import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ironleaf Impaler (The Griffon's Saddlebag: Book Two; the Javelin and Spear records share it): a +1
 * weapon with 5 charges back at dawn (DDB's). A ranged attack with it can spend a charge: hit or miss
 * it bursts into thorny shrapnel at the target, and the target and each creature within 10 feet make a
 * DC 15 Dexterity save against 1d8 piercing, half on a success (a target the attack hit fails
 * automatically). DDB's save becomes Thorny Shrapnel in place of its "Restriction:" attack; the seed
 * regrowing the weapon in your hand is text.
 */
export default class IronleafImpaler extends WeaponProperties {

  static SHRAPNEL = "Thorny Shrapnel";

  get shrapnelRange(): { value: string | null; units: TDistanceUnit; special?: string } {
    // DDB's ammunition-typed parent has no range of its own
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon"
      ? weaponRange(this)
      : { value: null, units: "spec", special: "The target of the ranged attack" };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(IronleafImpaler.SHRAPNEL, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You make a ranged attack with the weapon and choose to spend a charge: hit or miss, it explodes at the target. A target the attack hit fails the save automatically; the seed then regrows the weapon in your hand",
        save: { ability: ["dex"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["piercing"] })],
        onSave: "half",
        template: { type: "sphere", size: "10", count: "", contiguous: false },
        range: this.shrapnelRange,
        charges: "1",
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

}
