import { activityDuration } from "../../data/ActivityShapes";
import PlacedZone from "../Generic/PlacedZone";

/**
 * The frozen ground is the generic placed zone's difficult terrain. Its Emanation originates from
 * the marked tree, not from Pengu-Z, so the area stays where it is placed rather than following
 * him, and it lasts for the hours the text gives.
 */
export default class FreezeTree extends PlacedZone {

  /** The area is frozen ("freezes"), which the generic's terrain words do not read from the terrain sentence. */
  override get terrain(): string[] {
    return (/\bfreezes\b/i).test(this.text) ? ["ice"] : super.terrain;
  }

  override get movesWithMonster(): boolean {
    return false;
  }

  get hours(): string | null {
    return (/\bmark a tree [^.]*?\bfor (\d+) hours?\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    const hours = this.hours;
    if (!this.isZone || !hours) return activity;
    return {
      ...activity,
      data: { ...activity.data, duration: activityDuration({ value: hours, units: "hour" }) },
    };
  }

}
