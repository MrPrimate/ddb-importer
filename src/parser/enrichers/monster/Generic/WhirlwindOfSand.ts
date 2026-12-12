import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterArmorClass from "./_MonsterArmorClass";
import Teleport from "./Teleport";
import { descriptionPatch, feetRange, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

const TELEPORT_ID = "ddbWhirlSandTele";
const BLINDED_ID = "ddbWhirlSandBlnd";

/**
 * The 2024 mummy lord's Whirlwind of Sand reaction: "Trigger: The mummy is hit by an attack roll.
 * Response: The mummy adds 2 to its AC against the attack, possibly causing the attack to miss, and
 * the mummy teleports up to 60 feet to an unoccupied space it can see. Each creature of its choice
 * that it can see within 5 feet of its destination space has the Blinded condition until the end
 * of the mummy's next turn." The reaction is a self use carrying the AC bonus as Parry does (until
 * the start of its next turn, ended by DAE when it is next attacked). The teleport is a Teleport use
 * beside it, and the blinding a special use after that, a stationary area around the mummy once it
 * stands in the destination space. The 2014
 * legendary action transforms, moves and reverts within the action, so it has no lasting effect and
 * is left to the parser.
 */
export default class WhirlwindOfSand extends _MonsterArmorClass {

  protected override get selfTarget(): boolean {
    return true;
  }

  protected override get defaultExpiry(): T5eEffectExpiry {
    return "sourceStart";
  }

  protected override get daeSpecialDurations(): TDAEOnlySpecialDuration[] {
    return ["isAttacked"];
  }

  protected override get effectNote(): string {
    return "The bonus is meant for the triggering attack only: delete the effect once that attack resolves.";
  }

  /** The blinding sentence, with the radius around the destination. */
  get blinding(): { sentence: string; within: string } | null {
    const sentence = this.sentences(this.text)
      .find((part) => (/\bwithin \d+ feet of its destination space has the Blinded condition\b/i).test(part));
    if (!sentence) return null;
    return { sentence, within: (/\bwithin (\d+) feet of its destination space\b/i).exec(sentence)?.[1] ?? "5" };
  }

  override get clearAutoEffects(): boolean {
    return this.benefit !== null;
  }

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    // the chat card carries the hand step too, not only the effect
    return {
      ...activity,
      rangeSelf: true,
      data: {
        ...activity.data,
        description: descriptionPatch({ value: `<p>${this.text}</p><p>${this.effectNote}</p>` }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.benefit) return [];
    const activities: IDDBAdditionalActivity[] = [];
    const distance = Teleport.selfTeleportDistance(this.text);
    if (distance) {
      activities.push(this.extra("Teleport", TELEPORT_ID, "teleport", {
        rangeOverride: feetRange(distance),
        targetOverride: targetPatch({ type: "self", count: "1", template: templatePatch(), prompt: false }),
        activationOverride: specialActivation(`Part of ${this.key}`),
      }));
    }
    const blinding = this.blinding;
    if (!blinding) return activities;
    const activity = this.extra(`${this.key}: Blinded`, BLINDED_ID, "utility", {
      activationOverride: specialActivation("After the reaction's teleport"),
      targetOverride: targetPatch({
        type: "creature",
        count: "",
        choice: true,
        // the area marks who was around the destination; it stays put if the mummy moves on
        template: templatePatch({ type: "radius", size: blinding.within, units: "ft", count: "1", stationary: true }),
      }),
      rangeOverride: rangePatch({ units: "self" }),
    });
    // extra() keeps secondary rolls effect-free; this activity exists to carry the Blinded effect
    activity.overrides = { ...activity.overrides, noeffect: false };
    return [...activities, activity];
  }

  override get effects(): IDDBEffectHint[] {
    const blinding = this.blinding;
    if (!this.benefit || !blinding) return super.effects;
    const duration = DDBDescriptions.getDuration(blinding.sentence, false);
    return [
      ...super.effects,
      {
        name: `${this.key}: Blinded`,
        activityMatch: `${this.key}: Blinded`,
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: duration.seconds,
          ...(duration.expiry ? { expiry: duration.expiry } : {}),
          description: `<p>${blinding.sentence}</p>`,
        },
      },
    ];
  }

}
