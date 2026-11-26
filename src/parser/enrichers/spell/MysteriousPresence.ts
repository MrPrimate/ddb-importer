import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A willing creature touched is shrouded: other creatures subtract 1d4 from Wisdom (Insight or
 * Perception) checks made against it. Those checks do not target the creature, so the penalty is
 * the effect's description.
 */
export default class MysteriousPresence extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "A willing creature you touch" },
          template: {},
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mysterious Presence",
        options: {
          description: "Other creatures subtract 1d4 from any Wisdom (Insight or Perception) checks made against you.",
        },
      },
    ];
  }

}
