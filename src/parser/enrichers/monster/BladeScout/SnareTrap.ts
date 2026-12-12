import { activityDuration } from "../../data/ActivityShapes";
import PlacedZone from "../Generic/PlacedZone";

/**
 * The trap is set down within reach and fires on a creature that enters, or starts its turn,
 * within its own radius of it: the area is that radius around the point the trap is placed, not
 * the reach. "The trap lasts for 1 minute" is the placing activity's duration, so the area ends
 * with it. Finding the hidden trap and sparing allies are by hand.
 */
export default class SnareTrap extends PlacedZone {

  get minutes(): string | null {
    return (/\bThe trap lasts for (\d+) minutes?\b/i).exec(this.text)?.[1] ?? null;
  }

  override get target(): PlacedZone["target"] {
    const radius = (/\bwithin (\d+) feet of the trap\b/i).exec(this.text)?.[1];
    if (!radius) return super.target;
    const placed = (/\bdeploys a [\w ]*?trap on a solid surface within (\d+) feet of itself\b/i).exec(this.text)?.[1] ?? null;
    return { template: { type: "circle", size: radius }, range: placed };
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    const minutes = this.minutes;
    if (!this.isZone || !minutes) return activity;
    return {
      ...activity,
      data: { ...activity.data, duration: activityDuration({ value: minutes, units: "minute" }) },
    };
  }

}
