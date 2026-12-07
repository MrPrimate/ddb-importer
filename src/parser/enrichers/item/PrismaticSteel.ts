import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setThrownAttackMode, thrownDamageAttack } from "./_ItemActivities";

/**
 * Prismatic steel (Northlands Worldbook), every "Prismatic Steel <weapon or armor>" record.
 *
 * A weapon (Very Rare, attunement): a creature outside its home plane hit with a melee attack is
 * banished there for 1 round, or indefinitely on a Critical Hit, though it can leave of its own
 * accord (Bifrost Banishment); while attuned you can summon the weapon to your empty hand as a Bonus
 * Action from any plane. The "Prismatic Steel Weapon" root is typed as ammunition and gets nothing.
 *
 * Armor (and the typeless "Prismatic Steel Armor" root): you automatically succeed on saves against
 * being pushed, pulled, teleported or otherwise moved against your will (by hand), and while attuned
 * you can teleport the armor onto or off your body as a Magic action, once per dawn.
 */
export default class PrismaticSteel extends DDBEnricherData {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  get isArmor(): boolean {
    return this.data.type === "equipment";
  }

  override get type(): IDDBActivityType | null {
    return this.isWeapon ? null : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const attuned = { visibility: { requireMagic: true } };
    if (this.isWeapon) {
      const banish = itemFeature("Bifrost Banishment", {
        condition: "You hit a creature that is outside its home plane with a melee attack: it is banished to its home plane for 1 round, or indefinitely on a Critical Hit (though it can leave of its own accord)",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: { value: "1", units: "round" },
      });
      const summon = itemFeature("Summon to Hand", {
        activationType: "bonus",
        condition: "While attuned: the weapon flies to your empty hand, even from another plane of existence",
      });
      foundry.utils.setProperty(summon, "overrides.data.visibility", attuned.visibility);
      return [banish, summon, ...thrownDamageAttack(this)];
    }
    if (this.isArmor) {
      const teleport = itemFeature("Teleport Armor", {
        activationType: "action",
        condition: "While attuned: teleport the armor onto or off of your body, even from another plane of existence; taken off, it appears in an adjacent space",
        period: "dawn",
      });
      foundry.utils.setProperty(teleport, "overrides.data.visibility", attuned.visibility);
      return [teleport];
    }
    return [];
  }

  override async cleanup(): Promise<void> {
    setThrownAttackMode(this);
  }

}
