import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowWeaponProperties from "./_GrimHollowWeaponProperties";

/**
 * Grim Hollow: Player's Guide ranged weapons with the Cumbersome property (Blunderbuss (Grim
 * Hollow), Flame Bellows; they route here by record name): their attack and damage rolls use
 * Strength, so the weapon's attacks roll with Strength instead of dnd5e's ranged Dexterity. The
 * book ties these weapons' special properties, Cumbersome among them, to the Advanced Weapon
 * Proficiency feat, which an item import cannot see: the activation condition tells a wielder
 * without the feat to switch the ability back to Dexterity.
 */
export default class GrimHollowCumbersomeWeapon extends DDBEnricherData {

  override get override(): IDDBOverrideData | null {
    if (this.data.type !== "weapon") return null;
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        GrimHollowWeaponProperties.applyCumbersome(Object.values(activities));
      },
    };
  }

}
