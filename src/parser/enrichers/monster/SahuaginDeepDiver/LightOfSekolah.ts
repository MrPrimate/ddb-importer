import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Any creature within 30 feet of the deep diver that can see the light must succeed": a radius
 * around the diver. "A creature charmed in this way is incapacitated as it stares at the light":
 * the charm also incapacitates.
 */
export default class LightOfSekolah extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bAny creature within (\d+) feet of the [\w ]+? that can see the light\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!radius) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: radius });
    target.affects = { ...target.affects, special: "Able to see the light" };
    return { rangeSelf: true, overrideTarget: true, data: { target } };
  }

  override async cleanup(): Promise<void> {
    if (!(/\bcharmed in this way is incapacitated\b/i).test(this.text)) return;
    for (const effect of (this.document.effects ?? []) as I5eEffectData[]) {
      const statuses = effect.statuses ?? [];
      if (!statuses.includes("charmed")) continue;
      effect.statuses = [...new Set([...statuses, "incapacitated"])];
    }
  }

}
