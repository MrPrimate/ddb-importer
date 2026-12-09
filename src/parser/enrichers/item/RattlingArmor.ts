import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";

/**
 * Rattling Armor (Book of Ebon Tides): necrotic resistance (DDB's modifier) and, once per dawn, an
 * action casts fear (on its own use; the cast is DDB's item spell or the one read from the
 * description).
 */
export default class RattlingArmor extends DDBEnricherData {

  static CASTS = [{ spell: "Fear" }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, RattlingArmor.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }
}
