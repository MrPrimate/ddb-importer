import { optinSkillAdvantage } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Earrings of Eclipse (Book of Ebon Tides): you can Hide while motionless in dim light or darkness even
 * when seen or unobscured (DDB's utility describes it), with Advantage on the Stealth check when in
 * darkness, an AC5e opt-in.
 */
export default class EarringsOfEclipse extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hide in Shadow",
      activationCondition: "Motionless in dim light or darkness: take the Hide action even when seen or unobscured; moving or acting reveals you",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Earrings of Eclipse: Hide in Darkness",
      "ste",
      "Stealth check to Hide while in darkness",
      "Advantage on the Dexterity (Stealth) check when you take the Hide action in darkness.",
    );
  }

}
