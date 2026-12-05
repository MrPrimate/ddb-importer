import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges } from "./_ItemActivities";

/**
 * Earworm: Deep Speech (DDB's modifier) and 4 charges, 1d4 back at dawn (DDB's uses), for detect
 * thoughts (2 charges) or dissonant whispers (1), save DC 15. Each cast is DDB's item spell or the
 * one read from the description, and the cleanup gives it its charges and DC. The parsed utility
 * spent a charge for nothing and is replaced by the casts.
 */
export default class Earworm extends DDBEnricherData {

  static CASTS = [
    { spell: "Detect Thoughts", charges: 2, dc: 15 },
    { spell: "Dissonant Whispers", charges: 1, dc: 15 },
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, Earworm.CASTS);
  }

}
