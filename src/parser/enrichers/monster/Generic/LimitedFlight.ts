import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Limited Flight (the Tyranny of Dragons dragon cultists): "The dragonfang can use a bonus action
 * to gain a flying speed of 30 feet until the end of its turn." A bonus action on the monster
 * gives the flying speed until the end of the turn. The Grimlore wurms' "can only fly for up to 1
 * minute at a time" is a limit on a speed they already have, and is left as text.
 */
export default class LimitedFlight extends _MonsterFeatureSupport {

  get flySpeed(): string | null {
    return (/\buse a bonus action to gain a flying speed of (\d+) feet until the end of its turn\b/i).exec(this.text)?.[1] ?? null;
  }

  override get type(): IDDBActivityType | null {
    return this.flySpeed ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.flySpeed) return null;
    return { targetSelf: true, noTemplate: true, activationType: "bonus" };
  }

  override get effects(): IDDBEffectHint[] {
    const speed = this.flySpeed;
    if (!speed) return [];
    return [
      {
        name: this.key,
        activityTypesMatch: ["utility"],
        changes: [_MonsterFeatureSupport.ChangeHelper.upgradeChange(speed, 20, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          // Expiry only: a turn change inside a round advances no world time, so a 6 s duration
          // would hold the speed past the end of this turn
          durationSeconds: null,
          expiry: "turnEnd",
          description: `<p>${this.text}</p>`,
        },
      },
    ];
  }

}
