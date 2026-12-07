import WeaponProperties from "./_WeaponProperties";
import { itemFeature, removeItemSpellCasts } from "./_ItemActivities";

/**
 * Shadow Blade (Northlands Worldbook), each "Shadow Blade (<sword>)" record and the root (typed as
 * ammunition, so it gets nothing, its DDB cast and charges included). DDB's 3 charges (1d3 at
 * sunset) and Shield cast for 1 charge (Phantasmal Parry) stand. Elusive Strike: when you miss with a
 * melee attack made with the blade, spend a charge to reroll the attack roll and use the new result.
 */
export default class ShadowBlade extends WeaponProperties {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    const elusive = itemFeature("Elusive Strike", {
      condition: "You miss with a melee attack made with the blade: reroll the attack roll and use the new result",
      charges: "1",
    });
    foundry.utils.setProperty(elusive, "overrides.data.visibility", { requireMagic: true });
    return [elusive];
  }

  override get override(): IDDBOverrideData {
    return this.isWeapon ? {} : this.noItemUses;
  }

  override async cleanup(): Promise<void> {
    if (!this.isWeapon) removeItemSpellCasts(this);
  }

}
