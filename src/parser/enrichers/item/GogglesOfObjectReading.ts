import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";

/**
 * Goggles of Object Reading (Explorer's Guide to Wildemount): Advantage on Intelligence (Arcana)
 * checks to reveal information about a creature or object you can see (an AC5e opt-in, or a disabled
 * transfer effect without it), and identify once per dawn (DDB's cast, spending the goggles' use).
 * The parsed description utility spends nothing.
 */
export default class GogglesOfObjectReading extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Object Reading",
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Goggles of Object Reading",
      "arc",
      "Arcana check to reveal information about a creature or object you can see",
      "You have Advantage on Intelligence (Arcana) checks made to reveal information about a creature or object you can see.",
    );
  }

}
