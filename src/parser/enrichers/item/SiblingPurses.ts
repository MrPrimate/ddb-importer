import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Sibling Purses (Obojima: Tales from the Tall Grass): an object placed in one pouch can be teleported
 * into the other when it is within 20 feet and has room. Send Object targets the object, with the
 * other pouch in range (the parse placed a 20-foot area around you).
 */
export default class SiblingPurses extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Send Object",
      activationCondition: "An object you placed in one pouch, while the other is within 20 feet and has room for it",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: feetRange("20"),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "An object of up to 5 pounds in one pouch",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
