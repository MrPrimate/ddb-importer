import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Delicious Pain: Toughened Flesh (DDB's reaction) gives Resistance to Bludgeoning, Piercing and
 * Slashing damage until the start of your next turn. The effect is built on the feat and links to
 * the merged action activity. Extends Generic so DDB's action-matched activities still build.
 */
export default class DeliciousPain extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Toughened Flesh",
        activityMatch: "Toughened Flesh",
        options: { expiry: "sourceStart" },
        changes: ["bludgeoning", "piercing", "slashing"].map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
      },
    ];
  }

}
