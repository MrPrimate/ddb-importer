import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Rattling Armor (Book of Ebon Tides): necrotic resistance (DDB's modifier) and, once per dawn, an
 * action casts fear (on its own use; a Cast utility stands in when the spell is not in the compendium).
 */
export default class RattlingArmor extends DDBEnricherData {

  static CASTS = [{ spell: "Fear" }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCastFallbacks(RattlingArmor.CASTS),
      ...ownUseCasts(this, RattlingArmor.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, RattlingArmor.CASTS);
    dropOwnUseCastFallbacks(this, RattlingArmor.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
