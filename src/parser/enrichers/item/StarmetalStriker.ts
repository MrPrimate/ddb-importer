import DDBEnricherData from "../data/DDBEnricherData";
import { noExtraAttackDamage, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Starmetal Striker (The Griffon's Saddlebag: Book One): a +2 light hammer dealing an extra 1d4 Cold on a
 * hit (Frozen Star, an attunement-gated damage enchantment in place of DDB's dice on the attack). It flies
 * back to your hand right after a ranged attack, so it gains the Returning property.
 */
export default class StarmetalStriker extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return noExtraAttackDamage();
  }

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment(
        "Starmetal Striker: Frozen Star",
        [weaponDamageBonus(this, "1d4[cold]")],
        { description: "The hammer deals an extra 1d4 Cold damage on a hit." },
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = [...new Set([...(system.properties ?? []), "ret"])];
      },
    };
  }

}
