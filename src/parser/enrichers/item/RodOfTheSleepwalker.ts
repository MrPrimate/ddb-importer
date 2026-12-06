import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Rod of the Sleepwalker (World of Warcraft): DDB's Dominate Monster (DC 17) once per dawn, which the
 * rod casts with a duration of Concentration, up to 8 hours. Creatures that don't sleep or are immune
 * to Exhaustion succeed automatically, and an affected creature remembers nothing: by hand, as is
 * extending the spell's Charmed effect, which keeps the spell's own hour.
 */
export default class RodOfTheSleepwalker extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Dominate Monster": {
        duration: { value: "8", units: "hour", special: "", concentration: true },
      },
    });
  }

}
