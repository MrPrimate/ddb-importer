import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Watch of Prospecting (Where Evil Lives): the parsed utility describes the ticking near gold; the
 * parse gave it a 30-foot area to place. Advantage on checks to find hidden treasure stays in the
 * description.
 */
export default class WatchOfProspecting extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Detect Gold",
      activationType: "special",
      activationCondition: "The second hand ticks loudly within 30 feet of an item worth at least 100 gp, partly or wholly gold, and not worn or carried by another creature",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
    };
  }

}
