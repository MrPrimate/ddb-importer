import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

const BLINDED_ID = "ddbEvilEyeBlind1";

/**
 * The Vistani Evil Eye (Curse of Strahd): "If the target succeeds on the initial saving throw,
 * Madam Eva is blinded until the end of her next turn." The Blinded condition falls on the caster,
 * not the target, so it is a special self use beside the parser's utility, used when the target
 * succeeds. The spells it casts are left to the GM. A printing with no such sentence (the 2024
 * Hold Person cast, the fomorian's psychic save) is left to the parser.
 */
export default class EvilEye extends _MonsterFeatureSupport {

  /**
   * "If the target succeeds on the initial saving throw, Madam Eva is blinded until ...". The
   * blinded subject must name the user ("Madam Eva", "the seer"): "the target", "it", "one of
   * its allies" or "the seer's apprentice" is someone else's outcome.
   */
  get backfire(): string | null {
    const words = (this.parser.ddbMonster?.name ?? "").toLowerCase().split(/[\s,()'’-]+/)
      .filter((word) => word.length > 3)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (words.length === 0) return null;
    return this.sentences(this.text).find((sentence) => {
      const subject = (/\bIf the target succeeds\b[^.,]*, ([^.,]*?) is blinded\b/i).exec(sentence)?.[1].toLowerCase();
      // "the seer's apprentice" is someone the seer names, not the seer
      if (!subject || (/['’]s\b|\b(?:its|their|his|her|target|ally|allies|creature)\b/).test(subject)) return false;
      return words.some((word) => new RegExp(`\\b${word}\\b`).test(subject));
    }) ?? null;
  }

  override get clearAutoEffects(): boolean {
    return this.backfire !== null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.backfire) return [];
    const activity = this.extra(`${this.key}: Blinded`, BLINDED_ID, "utility", {
      targetOverride: targetPatch({ type: "self", count: "1", template: templatePatch({ type: "" }) }),
      rangeOverride: rangePatch({ units: "self" }),
      activationOverride: specialActivation("The target succeeds on the initial saving throw"),
    });
    // extra() keeps secondary rolls effect-free; this activity exists to carry the Blinded effect
    activity.overrides = { ...activity.overrides, noeffect: false };
    return [activity];
  }

  override get effects(): IDDBEffectHint[] {
    const backfire = this.backfire;
    if (!backfire) return [];
    const duration = DDBDescriptions.getDuration(backfire, false);
    return [
      {
        name: `${this.key}: Blinded`,
        activityMatch: `${this.key}: Blinded`,
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: duration.seconds,
          ...(duration.expiry ? { expiry: duration.expiry } : {}),
          description: `<p>${backfire}</p>`,
        },
      },
    ];
  }

}
