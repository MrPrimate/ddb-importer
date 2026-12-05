import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Robe of Stars: six stars, each pulled off to cast magic missile at level 5, and "daily at dusk,
 * 1d6 removed stars reappear", a recovery the charge reader does not see in star wording. The
 * item's own activity is the Astral Plane trip, which spends no star, named as in the official
 * dnd5e copy.
 */
export default class RobeOfStars extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Enter/Exit Astral Plane",
      activationType: "action",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dusk", type: "formula", formula: "1d6" }]);
  }

  /** each star is one magic missile, DDB's 2014 spell or the one read from the description */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Magic Missile", charges: 1 }]);
  }

}
