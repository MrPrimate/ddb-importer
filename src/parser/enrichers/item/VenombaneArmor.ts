import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Venombane Armor (The Griffon's Saddlebag: Book One), every armor record: you can't be caught in webs
 * and move through them as Difficult Terrain. Taking Poison damage, a Reaction reduces it by 1d8 plus
 * your Constitution modifier (Absorb Poison, DDB's reaction given the roll).
 */
export default class VenombaneArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Absorb Poison",
      activationType: "reaction",
      activationCondition: "You take Poison damage while wearing the armor: reduce the damage by the roll",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      noeffect: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d8 + @abilities.con.mod", name: "Damage Reduced" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
