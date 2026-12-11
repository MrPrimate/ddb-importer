import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityRange } from "../data/ActivityShapes";

/**
 * Blade of the Wood and its sword records (Humblewood Campaign Setting): +1 (DDB's), 2 charges
 * regaining one at dawn (DDB's record leaves out the recovery), and a charge casts spike growth
 * (save DC 16) centred on yourself; you pass through the terrain unaffected. The cast is DDB's item
 * spell or the one read from the description.
 */
export default class BladeOfTheWood extends DDBEnricherData {

  static CASTS = [
    { spell: "Spike Growth", charges: 1, dc: 16 },
  ];

  // dnd5e's placement and the spell's own Perception check DC do not know either rule
  static CONDITION = "Centred on yourself; you can pass through the terrain unaffected; DC 16 to spot the thorns";

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, BladeOfTheWood.CASTS);
    setItemCastDetails(this.data, {
      "Spike Growth": {
        range: activityRange({ units: "self", value: "" }),
        activation: actionActivation(BladeOfTheWood.CONDITION),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "dawn", type: "formula", formula: "1" }]);
  }
}
