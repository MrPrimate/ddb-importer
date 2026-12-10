import _Warlord from "./_Warlord";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * Warlord level 2. A pool of Leadership Dice equal to the Warlord level, regained on a Short or
 * Long Rest; the die size and the per-turn spending limit are Warlord scale values. DDB ships the pool
 * as a fixed number (20 at level 20) and the Noble's Destined Leader dice as a second 3-use pool,
 * so both are folded into one formula here.
 *
 * The DDB actions (Rallying Mark, Urgent Orders, Helpful Word) become activities of this feature,
 * shaped by their own enrichers.
 */
export default class LeadershipDice extends _Warlord {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  // the feature builds no activity of its own: DDB's same-named action supplies the roll
  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.UTILITY : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    // the "Leadership Dice" action itself: roll one die
    return {
      name: "Roll Leadership Die",
      // the options spend their own dice; this is a plain roll for anything that has already paid
      noConsumeTargets: true,
      activationType: "special",
      targetType: "self",
      rangeSelf: true,
      data: {
        roll: activityRoll({ formula: _Warlord.DIE, name: "Leadership Die", visible: false }),
      },
    };
  }

  /** A Noble character import folds Destined Leader's dice into this pool (see DestinedLeader). */
  get foldsDestinedLeader(): boolean {
    return !this.ddbParser?.isMuncher && (this.hasSubclass("Noble’s Presence") || this.hasSubclass("Noble's Presence"));
  }

  get maxFormula(): string {
    if (this.foldsDestinedLeader) {
      const noble = this.subclassIdentifier("Noble’s Presence", { className: "Warlord" });
      return `${_Warlord.WARLORD_LEVEL} + @scale.${noble}.bonus-leadership-dice`;
    }
    return _Warlord.WARLORD_LEVEL;
  }

  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Leadership Dice",
      max: this.maxFormula,
      period: "sr",
    });
    if (this.foldsDestinedLeader) {
      // DDB counts the Destined Leader dice spent on their own action
      const bonusSpent = this._getSpentValue("class", "Leadership Dice: Destined Leader") ?? 0;
      uses.spent = (uses.spent ?? 0) + bonusSpent;
    }
    return { uses };
  }

}
