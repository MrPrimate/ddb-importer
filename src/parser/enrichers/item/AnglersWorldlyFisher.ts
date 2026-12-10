import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Angler's Worldly Fisher (The Griffon's Saddlebag: Book Two): the command word casts the line at a
 * point within 30 feet, where it fishes a random body of water on the Material Plane; Advantage on
 * checks to catch fish is by hand. The parse read the point as a 30-foot radius around you.
 */
export default class AnglersWorldlyFisher extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast the Line",
      activationCondition: "Speak the command word and cast at a point you can see; Advantage on ability checks to catch fish",
      overrideActivation: true,
      noTemplate: true,
      overrideTemplate: true,
      data: {
        range: feetRange("30"),
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

}
