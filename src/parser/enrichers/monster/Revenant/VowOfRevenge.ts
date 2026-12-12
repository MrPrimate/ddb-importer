import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * The revenant curses one creature it can see within 30 feet. The curse lasts until the revenant
 * vows revenge on another creature, so it has no duration of its own.
 */
export default class VowOfRevenge extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "1",
      data: { range: rangePatch({ units: "ft", value: "30", special: "" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vow of Revenge: Cursed",
        statuses: ["Cursed"],
        activityTypesMatch: ["utility"],
        options: {
          description: "Cursed by the revenant, which knows the distance and direction to the target, even on another plane. The curse ends if the revenant uses Vow of Revenge on a different creature.",
        },
      },
    ];
  }

}
