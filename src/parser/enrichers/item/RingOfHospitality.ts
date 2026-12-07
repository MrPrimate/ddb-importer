import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/** Ring of Hospitality (Northlands Worldbook): Advantage on Persuasion checks to request shelter, as an opt-in. */
export default class RingOfHospitality extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Ring of Hospitality",
      "per",
      "An Influence action to request shelter from a creature that can understand you",
      "Advantage on Charisma (Persuasion) checks when you take the Influence action to request shelter from another creature that can understand you.",
    );
  }

}
