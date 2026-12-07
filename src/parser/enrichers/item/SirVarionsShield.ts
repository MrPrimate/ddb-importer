import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Sir Varion's Shield (The Griffon's Saddlebag: Book Two): +1 AC beyond the shield's own (DDB's), and
 * while holding it you ignore nonmagical difficult terrain.
 */
export default class SirVarionsShield extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Sir Varion's Shield",
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("nonmagical", 20, "system.attributes.movement.ignoredDifficultTerrain")],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "While holding the shield, you ignore nonmagical difficult terrain.",
      },
    }];
  }

}
