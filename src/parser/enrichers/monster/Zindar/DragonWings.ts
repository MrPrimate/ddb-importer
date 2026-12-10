import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The wings give a flying speed until they are dismissed, so the effect has no duration and is
 * removed by hand.
 */
export default class DragonWings extends _MonsterFeatureSupport {

  get flySpeed(): string | null {
    return (/\bgaining a flying speed of (\d+) feet until (?:he|she|it|they) dismiss/i).exec(this.text)?.[1] ?? null;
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
          durationSeconds: null,
          description: `Flying speed of ${speed} feet until the wings are dismissed as a bonus action.`,
        },
      },
    ];
  }

}
