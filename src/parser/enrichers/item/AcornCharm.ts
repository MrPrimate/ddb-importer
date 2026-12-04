import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage } from "./_ItemActivities";

/**
 * Acorn Charm (The Griffon's Saddlebag: Book Two): Advantage on Charisma checks to interact with
 * plants (an AC5e opt-in, a disabled fallback without it); speaking with plant creatures is the
 * parsed description utility.
 */
export default class AcornCharm extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Acorn Charm: Green Tongue",
      ["cha"],
      "Charisma check to interact with plants",
      "Advantage on Charisma checks made to interact with plants.",
    );
  }

}
