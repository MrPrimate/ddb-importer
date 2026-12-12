import SummonCreatures from "../Generic/SummonCreatures";
import type { parseSummon } from "../Generic/_SummonText";

/**
 * Animating Worms: the touched humanoid corpse rises "as a skeleton or zombie (the suffragan's
 * choice) under the suffragan's control", a summon with a Skeleton and a Zombie profile placed
 * within reach. Picking the corpse is by hand.
 */
export default class AnimatingWorms extends SummonCreatures {

  override get summon(): ReturnType<typeof parseSummon> {
    return {
      creatures: [
        { name: "Skeleton", count: "1", upTo: false },
        { name: "Zombie", count: "1", upTo: false },
      ],
      tagged: true,
      challenge: null,
      range: "5",
      duration: null,
      chance: null,
      delay: null,
    };
  }

}
