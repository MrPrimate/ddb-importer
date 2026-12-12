import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch } from "../../data/ActivityShapes";

/**
 * Divisive Chatter: up to four creatures save or are irritated for 1 minute, spending their action
 * each turn arguing with an ally (by hand), with a save at the end of each of their turns.
 */
export default class DivisiveChatter extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ override: true, type: "creature", count: "4" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Irritated",
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: 60,
          description: "Must spend its action on each of its turns arguing with, complaining about, or otherwise expressing unhappiness toward one of its allies. Repeat the save at the end of each turn.",
        },
      },
    ];
  }

}
