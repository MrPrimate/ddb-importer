import { optinCheckAdvantage } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Boots of Dancing (Book of Ebon Tides): leap 10 feet straight up and fall up to 30 feet unharmed (DDB's
 * utility describes it). Worn with a ring of dancing, Advantage on every Charisma check, an AC5e
 * opt-in.
 */
export default class BootsOfDancing extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Boots of Dancing: Dancer's Grace",
      ["cha"],
      "Charisma check while also wearing a ring of dancing",
      "While also wearing a ring of dancing, Advantage on all Charisma ability checks.",
    );
  }

}
