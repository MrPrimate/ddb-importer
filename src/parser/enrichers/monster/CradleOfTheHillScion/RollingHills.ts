import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The wave starts at a point within range and is up to 30 feet on each side, so its area is a cube
 * of that size at range, not a radius the size of the range. A failed save knocks the creature
 * prone and buries it: restrained, with total cover, until the parser's escape check frees it.
 */
export default class RollingHills extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const range = (/\bfrom a point on the ground within (\d+) feet\b/i).exec(this.text)?.[1];
    const side = (/\bup to (\d+) feet long, up to \1 feet tall, and up to \1 feet wide\b/i).exec(this.text)?.[1];
    if (!range || !side) return null;
    return {
      primaryOnly: true,
      overrideTarget: true,
      overrideRange: true,
      rangeValue: Number(range),
      rangeType: "ft",
      data: { target: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "cube", size: side }) } as Partial<I5eActivity>,
    };
  }

  get buried(): boolean {
    return (/\bA buried creature has the restrained condition, has total cover\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.buried;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.buried) return [];
    return [
      {
        name: "Rolling Hills: Buried",
        statuses: ["Prone", "Restrained", "coverTotal", ...((/\bcan't breathe\b/i).test(this.text) ? ["suffocation"] : [])],
        activityTypesMatch: ["save"],
        options: { description: "Prone and buried: restrained, with total cover, and unable to breathe until a successful escape check digs it out." },
      },
    ];
  }

}
