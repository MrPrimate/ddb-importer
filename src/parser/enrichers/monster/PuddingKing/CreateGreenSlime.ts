import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * "The slime appears on a section of wall, ceiling, or floor within 30 feet": the distance is the
 * range of the placement, which the parser also reads as a 30 foot radius area.
 */
export default class CreateGreenSlime extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noTemplate: true };
  }

}
