import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Wing Crest Shield (Humblewood Campaign Setting): +1 AC (DDB's) and, as an action, gust of wind
 * (save DC 15) once per dawn, on the cast's own use.
 */
export default class WingCrestShield extends DDBEnricherData {

  static CASTS = [
    { spell: "Gust of Wind", dc: 15 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCastFallbacks(WingCrestShield.CASTS),
      ...ownUseCasts(this, WingCrestShield.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, WingCrestShield.CASTS);
    dropOwnUseCastFallbacks(this, WingCrestShield.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      // the cast's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
