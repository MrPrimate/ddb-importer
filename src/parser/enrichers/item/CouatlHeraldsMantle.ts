import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";

/**
 * Couatl Herald's Mantle (The Griffon's Saddlebag: Book One): a cloak attuned by a good creature.
 * Advantage on saves to avoid or end the Poisoned condition and magical contagions (an AC5e opt-in,
 * else a disabled effect to enable for such a save); immunity to emotion-sensing effects is by hand.
 * Flight of the Couatls: a disabled effect to enable with three such items attuned.
 */
export default class CouatlHeraldsMantle extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSaveAdvantage(
        "Couatl Herald's Mantle: Purity",
        "A save to avoid or end the Poisoned condition or a magical contagion",
        "Advantage on saving throws to avoid or end the Poisoned condition and the effects of magical contagions.",
      ),
      couatlFlight(),
    ];
  }

  override get override(): IDDBOverrideData {
    return { func: ({ enricher }) => dropCouatlAutoFlight(enricher.data) };
  }

}
