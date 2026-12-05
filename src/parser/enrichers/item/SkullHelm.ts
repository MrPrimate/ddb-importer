import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastUses } from "./_ItemActivities";

/**
 * Skull Helm (The Book of Many Things): DDB's cold, poison and necrotic resistances are kept; spirit of
 * death cast from it once per dawn with no material components (the parse made a bare utility).
 */
export default class SkullHelm extends DDBEnricherData {

  static SPELL = "Spirit of Death";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** The cast, DDB's item spell or the one read from the description, once per dawn. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [SkullHelm.SPELL] });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
