import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { weaponStrike } from "./_ItemActivities";

/**
 * Dragon Edge Weapon (The Griffon's Saddlebag: Book One), the root and each weapon (the name hint): a
 * simple piercing or slashing weapon from a dragon's claw or tooth, +1 or +2 for an adult's or
 * ancient's (DDB's bonus on each record). The first hit on each of your turns from an attack roll
 * with Advantage deals an extra 1d6 of the dragon's breath weapon type (Draconic Strike, in place of
 * DDB's restricted attack).
 */
export default class DragonEdgeWeapon extends WeaponProperties {

  // DDB's list of breath weapon damage types
  static BREATH_TYPES = ["acid", "cold", "fire", "lightning", "poison", "force", "necrotic", "psychic", "radiant", "thunder"];

  get isWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon";
  }

  // the root's primary is a description-only utility with nothing to replace it
  override get stopDefaultActivity(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [weaponStrike("Draconic Strike", {
      parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: DragonEdgeWeapon.BREATH_TYPES })],
      condition: "The first time on each of your turns you hit a creature with an attack roll you had Advantage on: the extra damage is the original dragon's breath weapon type",
    })];
  }

}
