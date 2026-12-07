import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";

/**
 * Couatl Herald's Radiance (The Griffon's Saddlebag: Book One): a staff attuned by a good creature. 5
 * charges, 1d3 + 2 back at dawn (DDB's): a charge casts create food and water, cure wounds (level 2
 * version), lesser restoration, protection from poison, sanctuary or shield with your own save DC
 * (DDB's casts). Spending the last charge risks losing the staff on a d20 roll of 1 (by hand). Flight
 * of the Couatls: a disabled effect to enable with three such items attuned.
 */
export default class CouatlHeraldsRadiance extends DDBEnricherData {

  static SPELLS = ["Create Food and Water", "Cure Wounds", "Lesser Restoration", "Protection from Poison", "Sanctuary", "Shield"];

  override get effects(): IDDBEffectHint[] {
    return [couatlFlight()];
  }

  override get override(): IDDBOverrideData {
    return { func: ({ enricher }) => dropCouatlAutoFlight(enricher.data) };
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links; a staff, so kept off midi's
  // hit path. Lesser restoration is the 2024 spell's bonus action, as the item casts 2024 spells
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    const activations: Record<string, TActivationCost> = {
      "Lesser Restoration": "bonus",
      "Sanctuary": "bonus",
      "Shield": "reaction",
    };
    return castFallbacks(CouatlHeraldsRadiance.SPELLS.map((spell) => ({
      spell,
      charges: 1,
      activationType: activations[spell] ?? "action",
      ...(spell === "Cure Wounds" ? { condition: "As a level 2 spell" } : {}),
    }))).map(offMidiHitPath);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.castFallbackActivities;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Cure Wounds": { level: 2 } });
    dropCastFallbacks(this, CouatlHeraldsRadiance.SPELLS);
  }

}
