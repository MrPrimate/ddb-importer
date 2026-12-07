import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/** Jotunskull Helm (Northlands Worldbook): Advantage on Intimidation checks against Giants while worn, as an opt-in. */
export default class JotunskullHelm extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Jotunskull Helm",
      "itm",
      "An Intimidation check against a Giant",
      "While you wear the helm, you have Advantage on Charisma (Intimidation) checks against Giants (at the GM's discretion).",
    );
  }

}
