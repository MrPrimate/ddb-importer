import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mantle of the Lightbender (Flee, Mortals!): once per dawn (DDB's use), when you are hit by an
 * attack from a creature relying on sight, your reaction makes the attack miss and puts you in an
 * unoccupied space you can see within 30 feet of the imprint left where you stood, which a teleport
 * activity moves you to. The parse gave it a 30-foot area and no target.
 */
export default class MantleOfTheLightbender extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id the parser gave the utility this replaces, so favourites and use settings survive
      id: "utilityManOfThLi",
      name: "Reveal Past Imprint",
      activationType: "reaction",
      activationCondition: "When you're hit with an attack, unless the attacker relies on senses other than sight or perceives illusions as false: the attack misses and you appear in an unoccupied space you can see within 30 feet of your imprint (select only your own token before teleporting)",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      // the dawn use spent in Foundry survives a re-import
      retainUseSpent: true,
    };
  }

}
