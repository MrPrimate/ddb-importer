import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Eyes of Akibu (Obojima: Tales from the Tall Grass): for 4 hours you can see up to 300 feet away
 * as if it were a tenth as far. Nothing in it can be automated, so pouring it applies the generic
 * tracking effect for the potion's duration.
 */
export default class EyesOfAkibu extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
