import { optinCheckAdvantage, optinSkillAdvantage } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ring of Dancing (Book of Ebon Tides): Advantage on Persuasion checks with any fey, giant or humanoid
 * that watched you dance or perform within 24 hours, and worn with boots of dancing, on every Charisma
 * check instead. Both are AC5e opt-ins.
 */
export default class RingOfDancing extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSkillAdvantage(
        "Ring of Dancing: Captivating Performance",
        "per",
        "Persuasion check with a fey, giant, or humanoid that watched you perform within 24 hours",
        "Advantage on Charisma (Persuasion) checks with any fey, giant, or humanoid who watched you dance, caper, or perform within 24 hours.",
      ),
      ...optinCheckAdvantage(
        "Ring of Dancing: Dancer's Grace",
        ["cha"],
        "Charisma check while also wearing boots of dancing",
        "While also wearing boots of dancing, Advantage on all Charisma ability checks.",
      ),
    ];
  }

}
