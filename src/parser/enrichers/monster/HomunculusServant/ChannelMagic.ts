import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * The homunculus's reaction delivers its creator's touch spell. The parser reads the trigger into
 * the activation condition; the 120 feet in it is the distance from the caster, given as the range
 * as the official actor does, since the parser leaves the reaction at self.
 */
export default class ChannelMagic extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: {
          value: 120,
          units: "ft",
          override: true,
        },
      },
    };
  }

}
