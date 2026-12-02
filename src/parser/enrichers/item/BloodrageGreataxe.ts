import DDBEnricherData from "../data/DDBEnricherData";
import { weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Bloodrage Greataxe (The Book of Many Things): +2 to attack and damage rolls with it while you have
 * half your hit points or fewer: rule bonuses on its own enchantment, gated on the hit point
 * percentage (as the White Dragon Mask). DDB carries no bonus.
 */
export default class BloodrageGreataxe extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const bloodied = [{ k: "attributes.hp.pct", o: "lte", v: 50 } as IEffectChangeFilter];
    return [weaponDamageEnchantment("Bloodrage", [
      DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "2", { conditions: [DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER, ...bloodied] }),
      weaponDamageBonus(this, "2", bloodied),
    ], { description: "+2 to attack and damage rolls with the greataxe while you have half your hit points or fewer." })];
  }

}
