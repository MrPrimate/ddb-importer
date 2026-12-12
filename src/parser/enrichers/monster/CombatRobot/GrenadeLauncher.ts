import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "fires a grenade at a point it can see within 120 feet ... explodes in a 20-foot-radius sphere
 * centered on that point": the sphere is shared by every grenade the robot can pick, so each
 * parsed grenade save is placed in it. The sleep grenade's Unconscious "ends on a creature early
 * if the creature takes damage", so it is rebuilt to end on damage with DAE and midi-qol, as the
 * parser's copy does not; another creature waking it is by hand.
 */
export default class GrenadeLauncher extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bexplodes in a (\d+)-foot-radius sphere centered on that point\b/i).exec(this.text)?.[1] ?? null;
  }

  /** The hours the sleep grenade's Unconscious lasts, when damage ends it early. */
  get sleepHours(): number | null {
    if (!(/\bends on a creature early if the creature takes damage\b/i).test(this.text)) return null;
    const hours = (/\bSleep Grenade\.[^.]*\bunconscious condition for (\d+) hours?\b/i).exec(this.text)?.[1];
    return hours ? Number(hours) : null;
  }

  override get clearAutoEffects(): boolean {
    return this.sleepHours !== null;
  }

  override get effects(): IDDBEffectHint[] {
    const hours = this.sleepHours;
    if (!hours) return [];
    return [
      {
        name: "Sleep Grenade: Unconscious",
        activityMatch: "Sleep Grenade",
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          expiry: null,
          durationSeconds: hours * 3600,
          description: "Unconscious until it takes damage, another creature uses an action to shake it awake, or the time runs out.",
        },
      },
    ];
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!radius) return null;
    return {
      data: {
        target: { ..._MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "sphere", size: radius }), override: true },
      },
    };
  }

}
