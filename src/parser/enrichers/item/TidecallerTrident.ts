import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Tidecaller Trident (The Book of Many Things): +2 (DDB's) and Advantage on its attacks while
 * underwater (a disabled enchantment on the trident to enable there); 3 charges (1d3 at dawn, DDB's):
 * control water (1) or tsunami (3), DC 15.
 */
export default class TidecallerTrident extends DDBEnricherData {

  static SPELLS: Record<string, number> = { "Control Water": 1, "Tsunami": 3 };

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return Object.entries(TidecallerTrident.SPELLS)
      .filter(([spell]) => !shipped.includes(spell))
      .map(([spell, charges]) => itemCast(spell, { charges, dc: 15 }));
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      type: "enchant",
      name: "Tidecaller: Underwater",
      options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: "Advantage on attack rolls with the trident while underwater. Enable it underwater." },
      changes: [DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", { conditions: [DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER, { k: "item.attuned", o: "exact", v: true }] })],
    }];
  }

  /** The casts, built or shipped: their charges, DC 15. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, Object.entries(TidecallerTrident.SPELLS).map(([spell, charges]) => ({ spell, charges, dc: 15 })));
    setItemCastDetails(this.data, Object.fromEntries(Object.keys(TidecallerTrident.SPELLS).map((spell) => [spell, { dc: 15 }])));
  }

}
