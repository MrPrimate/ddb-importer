import DDBEnricherData from "../data/DDBEnricherData";
import { noExtraAttackDamage, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Starbreaker (The Griffon's Saddlebag: Book One): a +2 morningstar dealing an extra 1d4 Radiant on a hit
 * (Starlit Strike, an attunement-gated damage enchantment in place of DDB's dice on the attack), with DDB's
 * once-per-dawn daylight cast. While held it sheds Bright Light in a 20-foot radius and Dim Light for 20
 * feet more: a light effect that follows the equipped weapon.
 */
export default class Starbreaker extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return noExtraAttackDamage();
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      weaponDamageEnchantment(
        "Starbreaker: Starlit Strike",
        [weaponDamageBonus(this, "1d4[radiant]")],
        { description: "The morningstar deals an extra 1d4 Radiant damage on a hit." },
      ),
      {
        name: "Starbreaker: Glow",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you hold the weapon it sheds Bright Light in a 20-foot radius and Dim Light for an additional 20 feet. Foundry suppresses this while the morningstar is unattuned; light the token by hand then.",
        },
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
      },
    ];
  }

}
