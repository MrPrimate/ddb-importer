import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";

/**
 * Ring of Candor (Arcana Unleashed: Deadfall): +5 to Wisdom (Insight) checks (DDB's modifier) and
 * Zone of Truth (save DC 13) once per dawn: the cast read from the description on its own dawn
 * use.
 */
export default class RingOfCandor extends DDBEnricherData {

  static CASTS = [
    { spell: "Zone of Truth", dc: 13 },
  ];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, RingOfCandor.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      // the cast's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }
}
