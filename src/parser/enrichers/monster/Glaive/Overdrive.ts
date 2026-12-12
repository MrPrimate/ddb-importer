import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Overdrive lasts 1 minute: Advantage on Strength checks and saves and a walking speed of 50 feet.
 * The +4 to melee weapon damage is the Spiked Glaive's own overdrive attack, so it is not added
 * again here. Ending it early when incapacitated, and Heatsink's recharge, are by hand.
 */
export default class Overdrive extends _MonsterFeatureSupport {

  get speed(): string | null {
    return (/\bspeed increases to (\d+) feet\b/i).exec(this.text)?.[1] ?? null;
  }

  get lasts(): boolean {
    return (/\benters a state of overdrive that lasts for 1 minute\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.lasts) return null;
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.lasts) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const speed = this.speed;
    return [
      {
        name: "Overdrive",
        activityTypesMatch: ["utility"],
        changes: [
          C.abilityCheckRollModeChange("str", C.ADVANTAGE),
          C.abilitySaveRollModeChange("str", C.ADVANTAGE),
          ...(speed ? [C.upgradeChange(speed, 20, "system.attributes.movement.speeds.walk")] : []),
        ],
        options: {
          durationSeconds: 60,
          description: `Advantage on Strength checks and saving throws${speed ? `, walking speed ${speed} feet` : ""}, and a +4 bonus to melee weapon damage (the Spiked Glaive's overdrive attack), for 1 minute or until incapacitated.`,
        },
      },
    ];
  }

}
