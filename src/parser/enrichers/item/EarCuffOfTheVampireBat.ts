import DDBEnricherData from "../data/DDBEnricherData";
import IgnoreDamageReduction from "./IgnoreDamageReduction";
import { damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Ear Cuff of the Vampire Bat (The Griffon's Saddlebag: Book One): after a failed Wisdom (Perception)
 * check relying on hearing, the cuff bites you for 1d4 + 1 Necrotic damage that ignores Resistance and
 * Immunity (the shared damage rule), and the damage taken is added to the check (by hand). DDB's
 * always-on Perception bonus is dropped.
 */
export default class EarCuffOfTheVampireBat extends IgnoreDamageReduction {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bat's Bite",
      activationType: "special",
      activationCondition: "You fail a Wisdom (Perception) check that relies on hearing: add the Necrotic damage you take to the check, potentially turning it into a success",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "1", type: "necrotic" })] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  // DDB's only effect is an always-on Perception bonus standing in for the bite
  override get clearAutoEffects(): boolean {
    return true;
  }

}
