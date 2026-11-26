import DDBEnricherData from "../data/DDBEnricherData";

/** The 30-foot emanation originates from the caster, so the range is self rather than touch. */
export default class Clue extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: { override: true, units: "self", value: null },
      },
    };
  }

}
