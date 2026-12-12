import SummonCreatures from "../Generic/SummonCreatures";
import type { parseSummon } from "../Generic/_SummonText";

/**
 * Arcane Doubling: at the start of each of its turns in combat the doppelrat's duplicates "form into
 * a swarm of rats in the doppelrat's space" for 1 minute, a Swarm of Rats summon. The two-swarm cap
 * and dismissing a swarm are by hand.
 */
export default class ArcaneDoubling extends SummonCreatures {

  override get summon(): ReturnType<typeof parseSummon> {
    return {
      creatures: [{ name: "Swarm of Rats", count: "1", upTo: false }],
      tagged: true,
      challenge: null,
      range: null,
      duration: { value: "1", units: "minute" },
      chance: null,
      delay: null,
    };
  }

}
