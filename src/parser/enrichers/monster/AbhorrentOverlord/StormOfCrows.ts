import { activityDuration } from "../../data/ActivityShapes";
import PlacedZone from "../Generic/PlacedZone";

/**
 * The swarm is the generic placed zone. "The sphere remains for 1 minute or until the overlord
 * loses concentration (as if concentrating on a spell)" is the placing activity's duration, so
 * the area ends with the concentration.
 */
export default class StormOfCrows extends PlacedZone {

  get minutes(): string | null {
    return (/\bremains for (\d+) minutes? or until [^.]*\bloses concentration\b/i).exec(this.text)?.[1] ?? null;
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

}
