import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Sandstorm Dancer (The Griffon's Saddlebag: Book One): 8 charges, 1d6 + 2 back at dawn (DDB's), casting
 * blur (2), call lightning (3), create or destroy water (1) or hallucinatory terrain (4) at save DC 15.
 */
export default class SandstormDancer extends DDBEnricherData {

  static CASTS = [
    { spell: "Blur", charges: 2 },
    { spell: "Call Lightning", charges: 3, dc: 15 },
    { spell: "Create or Destroy Water", charges: 1 },
    { spell: "Hallucinatory Terrain", charges: 4, dc: 15 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(SandstormDancer.CASTS);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(SandstormDancer.CASTS.map((cast) => [cast.spell, { dc: 15 }])));
    dropCastFallbacks(this, SandstormDancer.CASTS.map((cast) => cast.spell));
  }

}
