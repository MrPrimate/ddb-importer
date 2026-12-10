import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Illusionist's Bracers (Guildmasters' Guide to Ravnica): whenever you cast a cantrip, a bonus
 * action on the same turn casts that cantrip a second time. The parse found the bonus action and
 * read "same turn" as a duration; the cantrip itself is cast from the spellbook.
 */
export default class IllusionistsBracers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast the Cantrip Again",
      activationType: "bonus",
      overrideActivation: true,
      activationCondition: "You cast a cantrip earlier this turn: cast that cantrip a second time",
      data: { duration: instantDuration() },
    };
  }

}
