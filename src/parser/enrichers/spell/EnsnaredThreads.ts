import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A failed Wisdom save binds the target's fate to the caster's, the marker: once per turn the first
 * attack that hits the caster hits the target instead, if it could be targeted (every such attack
 * from an 8th-level slot), which the table redirects.
 */
export default class EnsnaredThreads extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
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
