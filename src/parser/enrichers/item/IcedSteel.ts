import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { optinSaveAdvantage, setThrownAttackMode, thrownDamageAttack } from "./_ItemActivities";

/**
 * Iced steel (Northlands Worldbook), every "Iced Steel <weapon, ammunition or armor>" record.
 *
 * A weapon's damage "is treated as Cold damage rather than the type the weapon normally deals, if
 * it would be advantageous to you": DDB's replace-damage-type modifier makes it Cold outright, so the
 * weapon offers both its own type and Cold, picked when the damage is rolled. Ammunition cannot change
 * its launcher's damage type in dnd5e (it can only replace or add a damage part), so iced steel
 * ammunition is left as DDB parses it, the choice made by hand.
 *
 * Armor (and the typeless "Iced Steel Armor" root): you automatically succeed on saves against
 * Extreme Heat, which is by hand, and have Advantage on saves against spells involving fire and heat,
 * an AC5e opt-in on saves with a disabled fallback to enable for such a save.
 */
export default class IcedSteel extends DDBEnricherData {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  get isArmor(): boolean {
    return this.data.type === "equipment";
  }

  // a weapon with its own thrown die (the Snaerispear) offers Cold on the throw too
  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    const thrown = this.isWeapon ? thrownDamageAttack(this, ["cold"]) : [];
    return thrown.length > 0 ? thrown : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isArmor) return [];
    return optinSaveAdvantage(
      "Iced Steel: Heat Ward",
      "a save against a spell involving fire or heat",
      "While wearing iced steel armor you have Advantage on saving throws against spells involving fire and heat, and automatically succeed on saving throws against Extreme Heat.",
    );
  }

  override get override(): IDDBOverrideData {
    if (!this.isWeapon) return {};
    const definition = (this.ddbParser as DDBItem | undefined)?.ddbDefinition;
    const own = definition?.damageType?.toLowerCase();
    return {
      func: () => {
        const base = foundry.utils.getProperty(this.data, "system.damage.base") as I5eDamagePart | undefined;
        if (!base) return;
        const types = [own, "cold"].filter((type): type is string => Boolean(type && CONFIG.DND5E.damageTypes[type]));
        base.types = [...new Set(types)];
      },
    };
  }

  override async cleanup(): Promise<void> {
    setThrownAttackMode(this);
  }

}
