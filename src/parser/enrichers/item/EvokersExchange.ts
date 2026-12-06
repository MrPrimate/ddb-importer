import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Evoker's Exchange (The Griffon's Saddlebag: Book Two): used as your spellcasting focus for a spell
 * of 1st level or higher that deals only fire or lightning damage and doesn't need concentration, it
 * can turn the fire into lightning or the lightning into fire (lightning then ignites unattended
 * flammable objects, and fire no longer does). With AC5e each conversion is an opt-in type override
 * on the spell's damage; without it the type is changed by hand.
 */
export default class EvokersExchange extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const when = "a spell of 1st level or higher cast through the amulet that deals only fire or lightning damage and doesn't require concentration";
    // only a spell dealing nothing but the converted type: AC5e lists the types a roll deals
    const only = (type: string) => [
      `damageTypes.${type}`,
      ...DDBEnricherData.allDamageTypes([type]).map((other) => `!damageTypes.${other}`),
    ].join(" && ");
    const conversion = (from: string, to: string): IDDBEffectHint => ({
      name: `Evoker's Exchange: ${from} to ${to}`,
      ac5eOnly: true,
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `override=${to.toLowerCase()}; addTo=all; optin; name=${from} to ${to}; description=Change the damage of ${when} from ${from.toLowerCase()} to ${to.toLowerCase()}; isSpell && !isHeal && !isCantrip && !itemProperties.concentration && ${only(from.toLowerCase())}`,
          20,
          "flags.automated-conditions-5e.damage.typeOverride",
        ),
      ],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: `You can change the ${from.toLowerCase()} damage of ${when} to ${to.toLowerCase()}.`,
      },
    });
    return [conversion("Fire", "Lightning"), conversion("Lightning", "Fire")];
  }

}
