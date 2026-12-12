import DDBEnricherData from "../data/DDBEnricherData";
import IllusionSeed from "./_IllusionSeed";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Bonfire Seed (Book of Ebon Tides): an illusion seed that becomes a 5-foot bonfire burning out in
 * 1d4 hours. Thrown into a creature's space, the throw is a ranged attack: on a miss the seed lands in
 * a neighbouring space, on a hit the creature standing in it takes 2d6 fire at the start of its turn.
 */
export default class BonfireSeed extends IllusionSeed {

  get creates(): string {
    return "it becomes a roaring bonfire about 5 feet across; thrown into a creature's space, make a ranged attack (on a miss the seed lands in a neighbouring space). Roll the 2d6 fire from this card for a creature standing in the fire at the start of its turn";
  }

  override get lasts(): string {
    return "1d4 hours, depending on the weather";
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  // the fire's damage is rolled from the throw's card, which outlives the last seed
  override get throwData(): Partial<I5eActivity> {
    return { damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["fire"] })] }) } as Partial<I5eActivity>;
  }

}
