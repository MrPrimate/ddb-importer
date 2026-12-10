import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Seeker's Compass (The Griffon's Saddlebag: Book Two): an action casts locate object, lasting 1 hour
 * without concentration, its small needle pointing at the object, once per dawn (DDB's).
 */
export default class SeekersCompass extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Locate Object": {
        activation: { type: "action", value: 1, condition: "Speak the command word: the compass's small needle points toward the object" },
        duration: durationPatch({ units: "hour", value: "1" }),
        ignoreProperties: ["concentration"],
      },
    });
  }

}
