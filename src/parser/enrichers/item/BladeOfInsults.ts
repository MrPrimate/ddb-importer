import WeaponProperties from "./_WeaponProperties";
import { removeItemSpellCasts, setItemCastDetails, setItemCastUses, setThrownAttackMode, thrownDamageAttack } from "./_ItemActivities";

/**
 * Blade of Insults (Northlands Worldbook), each "Blade of Insults (<weapon>)" record and the root
 * (typed as ammunition, so it gets nothing, its DDB cast included). After you deal damage with the
 * weapon on your turn, you can cast Vicious Mockery at the creature you damaged as a Bonus Action:
 * DDB's cast, at will (an item cantrip), with that activation. Spending a Bardic Inspiration use with
 * it is by hand.
 */
export default class BladeOfInsults extends WeaponProperties {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  // DDB's proficiency modifier would add the base weapon to the wielder's proficiencies
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    const thrown = this.isWeapon ? thrownDamageAttack(this) : [];
    return thrown.length > 0 ? thrown : null;
  }

  override async cleanup(): Promise<void> {
    setThrownAttackMode(this);
    if (!this.isWeapon) {
      removeItemSpellCasts(this);
      return;
    }
    setItemCastUses(this.data, { unlimited: ["Vicious Mockery"] });
    setItemCastDetails(this.data, {
      "Vicious Mockery": {
        activation: {
          type: "bonus",
          value: 1,
          condition: "You dealt damage with this weapon on your turn: target the creature you damaged. You can also expend a use of your Bardic Inspiration as part of this Bonus Action, which otherwise works as normal",
        },
      },
    });
  }

}
