import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Ring of Solar's Sight (The Griffon's Saddlebag: Book Two): 4 charges, 1d3 + 1 back at dawn (DDB's).
 * A bonus action and a charge cast hunter's mark (DDB's cast) lasting 1 minute; your weapon attacks
 * against the marked target gain +2 and deal radiant damage instead of their normal type on a hit (by
 * hand). DDB's bonus action utility is replaced.
 */
export default class RingOfSolarsSight extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Hunter's Mark": {
        activation: { type: "bonus", value: 1, condition: "While wearing the ring: lasts 1 minute. Your weapon attack rolls against the marked target gain a +2 bonus, and a hit deals radiant damage instead of the weapon's normal damage type (both by hand)" },
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: true }),
      },
    });
  }

}
