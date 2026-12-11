import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, instantDuration, limitedUses, specialRange } from "../data/ActivityShapes";

/**
 * Band of Mirrored Essence (The Griffon's Saddlebag: Book One): reducing a Small or larger enemy to 0
 * hit points lets a reaction capture part of its essence (Capture Essence, its own use, back after
 * 1d8 hours by hand); the ring holds one at a time. A Magic action releases it for 8 hours, either as
 * the creature's illusory appearance (Assume Appearance; a DC 16 Intelligence (Investigation) check
 * sees through it) or as one of its features (Assume Feature: a skill or saving throw proficiency,
 * damage resistance, condition immunity, special sense, language or water breathing, by hand).
 */
export default class BandOfMirroredEssence extends DDBEnricherData {

  static ENDS = "It ends early if you dismiss it as a Bonus Action, have the Unconscious condition or die";

  override get activity(): IDDBActivityData {
    return {
      name: "Capture Essence",
      activationType: "reaction",
      activationCondition: "When you reduce a Small or larger enemy to 0 Hit Points while wearing the ring: it holds that essence, replacing any it already had. It can capture another after 1d8 hours (restore the use by hand)",
      overrideActivation: true,
      // it never follows a hit, which is when midi offers an unconditioned reaction
      midiManualReaction: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: limitedUses({ max: "1" }),
        range: specialRange("The enemy you reduced to 0 Hit Points"),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Assume Appearance", {
        activationType: "action",
        condition: `Release the captured essence: if the creature is no more than one size larger or smaller than you, an illusion gives you its appearance and voice, and you understand its languages. Another creature sees through it with a DC 16 Intelligence (Investigation) check, and physical interaction reveals it. ${BandOfMirroredEssence.ENDS}`,
        duration: activityDuration({ units: "hour", value: "8" }),
      }),
      itemFeature("Assume Feature", {
        activationType: "action",
        condition: `Release the captured essence: gain one skill or saving throw proficiency, Damage Resistance, Condition Immunity, special sense or language the creature had, or its ability to breathe underwater. ${BandOfMirroredEssence.ENDS}`,
        duration: activityDuration({ units: "hour", value: "8" }),
      }),
    ];
  }

}
