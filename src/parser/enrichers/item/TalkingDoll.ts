import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Talking Doll: the official item has no activity, and the parsed description utility stays. The
 * text's 5 feet is how near a trigger must be to the doll, not an area, so it places no template.
 */
export default class TalkingDoll extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noTemplate: true };
  }

}
