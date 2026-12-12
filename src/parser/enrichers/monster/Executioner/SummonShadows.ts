import SummonCreatures from "../Generic/SummonCreatures";
import type { parseSummon } from "../Generic/_SummonText";

/**
 * Summon Shadows: "Each target's spirit rises as a shadow" names the creature only through what the
 * corpses become, which the summon text reader does not take as a creature, so the summon is up to
 * six Shadows, within 60 feet, for 1 minute. Picking violently killed humanoid corpses, and the
 * shadows vanishing with the Executioner, are by hand.
 */
export default class SummonShadows extends SummonCreatures {

  override get summon(): ReturnType<typeof parseSummon> {
    return {
      creatures: [{ name: "Shadow", count: "6", upTo: true }],
      tagged: true,
      challenge: null,
      range: "60",
      duration: { value: "1", units: "minute" },
      chance: null,
      delay: null,
    };
  }

}
