import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Clockwork Inkbeetle (The Griffon's Saddlebag: Book One): a mapping beetle whose dial changes scale
 * as a Magic action (DDB's utility, without the 5-foot area the parse reads from its text).
 */
export default class ClockworkInkbeetle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Change Scale",
      noTemplate: true,
    };
  }

}
