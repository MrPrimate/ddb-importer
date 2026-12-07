import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Liar's Lyre (The Griffon's Saddlebag: Book One): Advantage on Charisma (Deception) checks made after
 * at least 1 minute spent convincing a creature of a lie (an opt-in), +1 to your spell save DC for
 * vicious mockery cast while holding it (text) and proficiency with the lyre while attuned (DDB's).
 */
export default class LiarsLyre extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Liar's Lyre",
      "dec",
      "you spent at least 1 minute convincing a creature of a lie",
      "Advantage on Charisma (Deception) checks made after spending at least 1 minute convincing a creature of a lie.",
    );
  }

}
