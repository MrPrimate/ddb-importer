import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * "A poisoned creature must repeat the saving throw at the end of its next turn. On a failed save,
 * it has the unconscious condition ... An unconscious creature is no longer poisoned and remains
 * unconscious for 1 hour, until it takes damage": the breath's failed save poisons until the end of
 * the creature's next turn, and a Repeat Save at that turn's end puts it to sleep for the hour
 * (ended by damage with DAE and midi-qol). The parser gave the Poisoned the sleep's hour. Shaking a
 * sleeper awake is by hand.
 */
export default class BreathOfTranquility extends _MonsterFeatureSupport {

  get staged(): boolean {
    return this.save() !== null
      && (/\brepeat the saving throw at the end of its next turn\b/i).test(this.text)
      && (/\bunconscious condition\b/i).test(this.text);
  }

  get sleepHours(): number | null {
    const hours = (/\bremains unconscious for (\d+) hours?\b/i).exec(this.text)?.[1];
    return hours ? Number(hours) : null;
  }

  override get clearAutoEffects(): boolean {
    return this.staged;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.staged) return [];
    const repeat = this.extra("Repeat Save", "ddbBreathTranqSv", "save", {
      generateSave: true,
      saveOverride: this.save(),
      activationOverride: activityActivation({
        type: "turnEnd",
        condition: "At the end of a poisoned creature's next turn: on a failure it falls unconscious, on a success the effect ends",
      }),
    });
    // extra() keeps secondary uses effect-free; this one carries the sleep
    repeat.overrides = { ...repeat.overrides, noConsumeTargets: true, noeffect: false };
    return [repeat];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.staged) return [];
    const hours = this.sleepHours;
    return [
      {
        name: "Breath of Tranquility: Poisoned",
        activityTypesMatch: ["save"],
        activityIdsExclude: ["ddbBreathTranqSv"],
        statuses: ["Poisoned"],
        options: {
          expiry: "targetEnd",
          durationSeconds: null,
          description: "Poisoned until the end of its next turn, when it repeats the saving throw.",
        },
      },
      {
        name: "Breath of Tranquility: Unconscious",
        activityMatch: "Repeat Save",
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          expiry: null,
          durationSeconds: hours ? hours * 3600 : null,
          description: "Unconscious until it takes damage, a creature uses an action to shake it awake, or the time runs out.",
        },
      },
    ];
  }

}
