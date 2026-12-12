import DDBDescriptions from "../../../lib/DDBDescriptions";
import { specialActivation } from "../../data/ActivityShapes";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A cast whose spell's failed save carries a condition of the feature's own: "The sarrukh uses
 * Spellcasting to cast Polymorph, and if the target fails its saving throw, the target also has the
 * Stunned condition until the end of its next turn", "The hag casts Counterspell ... If the target
 * fails its saving throw, it is cursed until the end of its next turn". A dnd5e cast activity has
 * no effects to apply, so the condition rides on a utility used when the target fails the spell's
 * save. Text without the wording, or with no cast the parser reads, changes nothing.
 */
export default class CastFailedSave extends _MonsterFeatureSupport {

  static ID = "ddbCastFailSave1";

  static FAILS = /\bif the target fails its saving throw,\s*/i;

  /** The clause after "if the target fails its saving throw", where the condition and its duration sit. */
  get clause(): string | null {
    const sentence = this.sentences(this.text).find((entry) => CastFailedSave.FAILS.test(entry));
    if (!sentence) return null;
    const match = CastFailedSave.FAILS.exec(sentence);
    return match ? sentence.slice(match.index + match[0].length) : null;
  }

  /**
   * The condition and what the text says of it after: the sentences that follow while they speak of
   * the target or the condition ("Until the curse ends, the target ...", "When the curse ends, ..."),
   * stopping at one about the monster ("The sarrukh can't take this action again ...").
   */
  get consequence(): string {
    const clause = this.clause;
    if (!clause) return "";
    const sentences = this.sentences(this.text);
    const start = sentences.findIndex((entry) => CastFailedSave.FAILS.test(entry));
    const following: string[] = [];
    for (const sentence of sentences.slice(start + 1)) {
      if (!(/^(?:it|its|the target|the curse|the cursed|until|when|while)\b/i).test(sentence)) break;
      following.push(sentence);
    }
    const text = [clause, ...following].join(" ");
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  }

  get spells(): string[] {
    return this.parser.getOtherCastSpells().map((spell) => spell.name);
  }

  get rider(): IParseStatusConditionResult | null {
    const clause = this.clause;
    if (!clause || this.spells.length === 0) return null;
    // "it is cursed until ...", "the target also has the Stunned condition until ..."
    const word = (/^(?:it|the target)(?: also)? (?:is|has the) (\w+)\b/i).exec(clause)?.[1];
    const result = word ? DDBDescriptions.conditionStatusFor(word, clause) : null;
    return result?.conditionName ? result : null;
  }

  get utilityName(): string {
    return `Failed Save: ${this.rider?.conditionName ?? ""}`;
  }

  override get clearAutoEffects(): boolean {
    return this.rider !== null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.rider) return [];
    const activity = this.extra(this.utilityName, CastFailedSave.ID, "utility", {
      activationOverride: specialActivation(`The target fails its saving throw against ${this.spells.join(" or ")}.`),
    });
    // extra() keeps secondary rolls effect-free; this activity exists to carry the condition
    activity.overrides = { ...activity.overrides, noeffect: false };
    return [activity];
  }

  override get effects(): IDDBEffectHint[] {
    const rider = this.rider;
    if (!rider?.conditionName) return [];
    const duration = DDBDescriptions.getDuration(this.clause ?? "", false);
    return [{
      name: `${this.key}: ${rider.conditionName}`,
      activityMatch: this.utilityName,
      statuses: [rider.conditionName] as IDDBEffectHint["statuses"],
      options: {
        transfer: false,
        ...(duration.expiry ? { expiry: duration.expiry } : {}),
        ...(duration.seconds ? { durationSeconds: duration.seconds } : {}),
        description: this.consequence,
      },
    }];
  }

}
