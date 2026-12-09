import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";

/**
 * Couatl Herald's Radiance (The Griffon's Saddlebag: Book One): a staff attuned by a good creature. 5
 * charges, 1d3 + 2 back at dawn (DDB's): a charge casts create food and water, cure wounds (level 2
 * version), lesser restoration, protection from poison, sanctuary or shield with your own save DC
 * (DDB's casts). Spending the last charge risks losing the staff on a d20 roll of 1 (by hand). Flight
 * of the Couatls: a disabled effect to enable with three such items attuned.
 */
export default class CouatlHeraldsRadiance extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [couatlFlight()];
  }

  override get override(): IDDBOverrideData {
    return { func: ({ enricher }) => dropCouatlAutoFlight(enricher.data) };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Cure Wounds": { level: 2 } });
  }
}
