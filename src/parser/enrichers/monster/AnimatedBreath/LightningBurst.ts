import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { feetRange, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * One bonus action: the animated breath teleports up to 30 feet, then each creature within 5 feet of
 * its new space takes the Lightning damage. The damage is a radius on the breath, not the teleport's
 * distance, and the teleport a special activity used as part of the burst.
 */
export default class LightningBurst extends _MonsterFeatureSupport {

  get distances(): { teleport: string; radius: string } | null {
    const teleport = this.text.match(/\bteleports to an unoccupied space it can see within (\d+) feet\b/i)?.[1];
    const radius = this.text.match(/\bwith(?:in)? (\d+) feet of the animated breath after it teleports\b/i)?.[1];
    return teleport && radius ? { teleport, radius } : null;
  }

  override get activity(): IDDBActivityData | null {
    const distances = this.distances;
    if (!distances) return null;
    return {
      rangeSelf: true,
      overrideTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ type: "radius", size: distances.radius, units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const distances = this.distances;
    if (!distances) return [];
    return [
      this.extra("Teleport", "ddbLightningTele", "teleport", {
        activationOverride: specialActivation("As part of Lightning Burst, before the burst"),
        rangeOverride: feetRange(distances.teleport),
        targetOverride: targetPatch({ type: "self", count: "1", template: templatePatch(), prompt: false }),
      }),
    ];
  }

}
