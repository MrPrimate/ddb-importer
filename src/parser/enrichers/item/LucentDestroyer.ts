import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Lucent Destroyer (Bigby Presents: Glory of the Giants): a +1 musket dealing radiant damage (DDB's)
 * that needs no ammunition and has no loading property (both dropped; DDB's firearm base keeps
 * them). While attuned, dancing lights at will; invoking the rune casts sunbeam (DC 17) once per
 * dawn. The casts are DDB's item spells or those read from the description, with a "Cast" utility
 * per spell standing in when the spell is not in the compendium.
 */
export default class LucentDestroyer extends DDBEnricherData {

  static CASTS = [{ spell: "Dancing Lights", atWill: true }, { spell: "Sunbeam", dc: 17 }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(LucentDestroyer.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, LucentDestroyer.CASTS);
    dropOwnUseCastFallbacks(this, LucentDestroyer.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string } };
        system.properties = (system.properties ?? []).filter((property) => !["amm", "lod"].includes(property));
        if (system.ammunition) system.ammunition.type = "";
      },
    };
  }

}
