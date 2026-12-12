import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * "Sul Khatesh conjures orbs of magical energy that plummet to the ground at three different points
 * she can see within 1 mile of her. Each creature in a 40-foot-radius sphere centered on each point
 * must make a DC 26 Dexterity saving throw": one save, its spheres placed together at the stated
 * range. The antimagic fields left behind are by hand.
 */
export default class ArcaneCataclysm extends _MonsterFeatureSupport {

  get points(): { count: string; miles: number } | null {
    const match = (/\bat (\w+) different points [\w ]+? within (\d+) miles?\b/i).exec(this.text);
    if (!match) return null;
    const word = match[1].toLowerCase();
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    return count ? { count, miles: Number(match[2]) } : null;
  }

  override get activity(): IDDBActivityData | null {
    const points = this.points;
    if (!points) return null;
    return {
      rangeValue: points.miles,
      rangeType: "mi",
      overrideRange: true,
      data: {
        target: targetPatch({
          template: templatePatch({ count: points.count }),
        }),
      },
    };
  }

}
