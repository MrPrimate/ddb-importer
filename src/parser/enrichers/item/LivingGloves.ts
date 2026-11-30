import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Living Gloves, the generic root (the concrete tool and skill records have no enricher): DDB's
 * modifiers grant Sleight of Hand and Thieves' Tools proficiency together, where the text offers a
 * choice, and its tool change is the effect generator's custom tool shape that crashes dnd5e's tool
 * preparation on an actor without that tool. The automatic effects are dropped and the
 * description utility kept.
 */
export default class LivingGloves extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

}
