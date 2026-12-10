import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Monocle of Secrets (Where Evil Lives): Advantage on ability checks to find secret doors and traps
 * while worn, an AC5e opt-in on every ability's checks (the text names no skill), and the parsed
 * action appraises a held mundane object.
 */
export default class MonocleOfSecrets extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Appraise an Object",
      activationType: "action",
      activationCondition: "While holding a mundane object: learn its exact value, its materials, and whether it is genuine or counterfeit",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Monocle of Secrets: Find Secret Doors and Traps",
      ["str", "dex", "con", "int", "wis", "cha"],
      "Ability check made to find a secret door or trap",
      "Advantage on ability checks made to find secret doors and traps.",
    );
  }

}
