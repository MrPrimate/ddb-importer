import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";

/**
 * Hazewalker Plate (Dungeons of Drakkenheim): sealed with the visor closed, it gives immunity to
 * disease and the Poisoned condition and resistance to necrotic and poison damage (DDB's effect),
 * Advantage on saves against contamination and no need to breathe (description). DDB's effect
 * also made the wearer immune to poison damage, which the armor only resists.
 */
export default class HazewalkerPlate extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.traits.di.value"]),
    };
  }

}
