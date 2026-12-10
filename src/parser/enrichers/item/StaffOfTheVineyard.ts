import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemUses, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Staff of the Vineyard (The Griffon's Saddlebag: Book Two), a quarterstaff for a cleric, druid, monk
 * or ranger. Up to 10 grapes hang from it (the item's uses), 1d10 regrowing at dawn: a creature within
 * reach eats one as an action, as a goodberry (Eat a Grape: 1 hit point). Once per dawn an action
 * casts entangle (DC 13, DDB's); a creature restrained by the vines that fails its Strength check to
 * escape is poisoned (drunk) until the end of its next turn (by hand).
 */
export default class StaffOfTheVineyard extends DDBEnricherData {

  static GRAPE = "Eat a Grape";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(StaffOfTheVineyard.GRAPE, DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["healing"] }), {
        activationType: "action",
        condition: "A creature within reach of the staff eats one grape, as a berry from the goodberry spell: it is also nourished for a day",
        selfTarget: false,
        range: { value: "5", units: "ft" },
        charges: "1",
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d10" }]);
  }

  override async cleanup(): Promise<void> {
    // the parse moves item-use spends onto each activity's own use for an item whose uses DDB ties
    // to its spell; the grapes are the item's uses
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.name !== StaffOfTheVineyard.GRAPE) continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
    setItemCastDetails(this.data, {
      Entangle: {
        activation: { type: "action", value: 1, condition: "While holding the staff: grapevines sprout. A restrained creature that fails its Strength check to free itself is drunk (poisoned) until the end of its next turn" },
        dc: 13,
      },
    });
  }

}
