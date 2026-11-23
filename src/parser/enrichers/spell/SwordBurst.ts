import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB sends the 2014 range as Self with a 5-foot range and no area, which builds a sizeless area
 * 5 feet away; the blades sweep every other creature within 5 feet of the caster.
 */
export default class SwordBurst extends DDBEnricherData {
  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.range": { value: null, units: "self" },
        "system.target": {
          affects: { count: "", type: "creature" },
          template: { type: "radius", size: "5", units: "ft" },
        },
        flags: {
          "midi-qol": {
            AoETargetType: "any",
            AoETargetTypeIncludeSelf: false,
          },
        },
      },
    };
  }

}
