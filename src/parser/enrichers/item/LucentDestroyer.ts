import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, ownUseCasts } from "./_ItemActivities";

/**
 * Lucent Destroyer (Bigby Presents: Glory of the Giants): a +1 musket dealing radiant damage (DDB's)
 * that needs no ammunition and has no loading property (both dropped; DDB's firearm base keeps
 * them). While attuned, dancing lights at will; invoking the rune casts sunbeam (DC 17) once per
 * dawn.
 */
export default class LucentDestroyer extends DDBEnricherData {

  static CASTS = [{ spell: "Dancing Lights", atWill: true }, { spell: "Sunbeam", dc: 17 }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, LucentDestroyer.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, LucentDestroyer.CASTS);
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
