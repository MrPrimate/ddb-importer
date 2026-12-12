import { activityDuration } from "../../data/ActivityShapes";
import PlacedZone from "../Generic/PlacedZone";

/**
 * The frozen cube is the generic placed zone: the action places it and the region fires the
 * save on a creature starting its turn there or entering it. The cube is difficult terrain
 * ("making that area Difficult Terrain"), a wording the generic does not read, and it lasts while
 * Pengu-Z concentrates, up to the minute the text gives, so the area ends with the concentration.
 * The condition the save inflicts ends "when the effect ends": the fired save joins Pengu-Z's
 * concentration on the cube (`joinConcentration`), so dnd5e ends the condition with it, and the
 * minute is a fallback cap.
 */
export default class DeepFreeze extends PlacedZone {

  /** The area is frozen ("freezes"), which the generic's terrain words do not read from the terrain sentence. */
  override get terrain(): string[] {
    return (/\bfreezes\b/i).test(this.text) ? ["ice"] : super.terrain;
  }

  override get isTerrain(): boolean {
    return super.isTerrain || (/\bmaking (?:that|the) area difficult terrain\b/i).test(this.text);
  }

  get minutes(): string | null {
    return (/\bmaintains concentration on it, up to (\d+) minutes?\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    const minutes = this.minutes;
    if (!this.isZone || !minutes) return activity;
    return {
      ...activity,
      data: { ...activity.data, duration: activityDuration({ value: minutes, units: "minute", concentration: true }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = super.additionalActivities;
    if (!this.minutes) return activities;
    for (const activity of activities) {
      if (activity.init?.name === this.triggerName) {
        foundry.utils.setProperty(activity, "overrides.data.flags.ddbimporter.joinConcentration", true);
      }
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const minutes = this.minutes;
    return super.effects.map((effect) => (minutes && !effect.options?.expiry
      ? { ...effect, options: { ...effect.options, durationSeconds: Number(minutes) * 60 } }
      : effect));
  }

}
