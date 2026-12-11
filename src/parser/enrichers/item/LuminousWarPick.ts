import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses } from "./_ItemActivities";
import { bonusActivation } from "../data/ActivityShapes";

/**
 * Luminous War Pick (Phandelver and Below: The Shattered Obelisk): a +1 war pick (DDB's). While
 * wielding it, cast daylight as a bonus action once per dawn, centered on a point on the pick (the
 * cast is DDB's item spell or the one read from the description).
 */
export default class LuminousWarPick extends DDBEnricherData {

  static CASTS = [{
    spell: "Daylight",
    activation: bonusActivation("While wielding the pick: the point you choose is on the war pick"),
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, LuminousWarPick.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
