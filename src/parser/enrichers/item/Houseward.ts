import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { activityActivation, durationPatch } from "../data/ActivityShapes";

/**
 * Houseward: a creature with the Mark of Warding spends 10 minutes touching the block to cast guards
 * and wards (an hour's casting otherwise), lasting 24 days, once per dawn. The cast spends the
 * item's use; the parser's bare utility would spend it again, so it is dropped.
 */
export default class Houseward extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Guards and Wards": {
        activation: activityActivation({
          type: "minute",
          value: 10,
          condition: "A creature with the Mark of Warding, touching the Houseward",
        }),
        duration: durationPatch({ units: "day", value: "24", special: "Ends early if the Houseward casts it again, a creature with the Mark of Warding spends 10 minutes touching it to end it, or the Houseward is removed from the area", concentration: false }),
      },
    });
  }

}
