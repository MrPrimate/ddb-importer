import _Warlord from "./_Warlord";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * Noble's Presence level 1. On a character import the extra Leadership Dice at warlord levels 3, 9
 * and 15 join the main pool (the Bonus Leadership Dice scale, read by the Leadership Dice enricher),
 * so DDB's separate "Leadership Dice: Destined Leader" pool and its roll are dropped. A munched copy
 * cannot know the Leadership Dice formula, so it keeps its own pool sized by the scale.
 */
export default class DestinedLeader extends _Warlord {

  /** True on a character import, where the Leadership Dice enricher folds these dice into its pool. */
  get folded(): boolean {
    return !this.ddbParser?.isMuncher;
  }

  override get type(): IDDBActivityType | null {
    return this.folded ? _Warlord.ACTIVITY_TYPES.NONE : null;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return !this.folded;
  }

  override get override(): IDDBOverrideData {
    if (!this.folded) {
      const noble = this.subclassIdentifier("Noble’s Presence", { className: "Warlord" });
      return {
        uses: this._getUsesWithSpent({
          type: "class",
          name: "Leadership Dice: Destined Leader",
          max: `@scale.${noble}.bonus-leadership-dice`,
          period: "sr",
        }),
      };
    }
    return {
      data: {
        system: {
          uses: limitedUses({ max: "", spent: null }),
        },
      },
    };
  }

}
