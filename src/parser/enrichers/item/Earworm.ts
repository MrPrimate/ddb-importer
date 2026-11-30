import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Earworm: Deep Speech (DDB's modifier) and 4 charges, 1d4 back at dawn (DDB's uses), for detect
 * thoughts (2 charges) or dissonant whispers (1), save DC 15. Casts are built when DDB ships no
 * item spell, and the cleanup gives a shipped one its charges and DC. The parsed utility spent a
 * charge for nothing and is replaced by the casts.
 */
export default class Earworm extends DDBEnricherData {

  static CASTS = [
    { spell: "Detect Thoughts", charges: 2, dc: 15 },
    { spell: "Dissonant Whispers", charges: 1, dc: 15 },
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return Earworm.CASTS
      .filter(({ spell }) => !shipped.includes(spell))
      .map(({ spell, charges, dc }) => itemCast(spell, { charges, dc }));
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, Earworm.CASTS);
  }

}
