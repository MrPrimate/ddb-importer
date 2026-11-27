import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed Wisdom save binds the target's fate to the caster's, the marker: once per turn the first
 * attack that hits the caster hits the target instead, if it could be targeted (every such attack
 * from an 8th-level slot), which the table redirects.
 */
export default class EnsnaredThreads extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ensnared Threads: Bound Fate",
        options: {
          description: "Your fate is tied to the caster's. Once per turn, the first attack that hits the caster hits you instead, if you could be its target (every such attack if the spell was cast with an 8th-level slot or higher).",
        },
      },
    ];
  }

}
