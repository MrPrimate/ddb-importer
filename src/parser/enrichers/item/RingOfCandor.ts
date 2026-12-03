import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Ring of Candor (Arcana Unleashed: Deadfall): +5 to Wisdom (Insight) checks (DDB's modifier) and
 * Zone of Truth (save DC 13) once per dawn, which DDB ships no item spell for: a cast on its own
 * dawn use, or a "Cast Zone of Truth" utility on the same use when the spell is missing from the
 * compendium.
 */
export default class RingOfCandor extends DDBEnricherData {

  static CASTS = [
    { spell: "Zone of Truth", dc: 13 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCastFallbacks(RingOfCandor.CASTS),
      ...ownUseCasts(this, RingOfCandor.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, RingOfCandor.CASTS);
    dropOwnUseCastFallbacks(this, RingOfCandor.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      // the cast's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
