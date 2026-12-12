import DDBEnricherData from "../data/DDBEnricherData";
import { descriptionPatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB's Exhaustion effect carried no level and a zero-second duration. A failed Constitution save
 * adds one Exhaustion level, which lasts until removed; reapplying the effect refreshes it rather
 * than adding a level, so a second level is raised by hand. A target below half its Hit Points saves
 * with Disadvantage, chosen in the save dialog.
 */
export default class SepticShock extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see that doesn't have all its Hit Points",
          override: true,
        }),
        description: descriptionPatch({
          chatFlavor: "A target with less than half its Hit Points saves with Disadvantage.",
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Septic Shock: Exhaustion",
        statuses: ["Exhaustion:1"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You gain 1 level of Exhaustion. If you already carry this effect from an earlier casting, raise its level by hand: applying it again only refreshes it.",
        },
      },
    ];
  }

}
