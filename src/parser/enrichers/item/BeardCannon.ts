import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityRange } from "../data/ActivityShapes";

/**
 * Beard Cannon (The Griffon's Saddlebag: Book Two): 6 beads, 1d6 of the fired ones returning at
 * dawn. When you take the Attack action, forgo one attack to fire a bead: a proficient ranged
 * weapon attack (15/30 feet) dealing 2d6 bludgeoning. The parse read it as a damage roll.
 */
export default class BeardCannon extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Fire a Bead",
      activationType: "special",
      activationCondition: "When you take the Attack action, forgo one of your attacks and speak the command word",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        // a flat bonus: the item is not a weapon, so dnd5e has no ability or proficiency for it
        attack: { ability: "", bonus: "@abilities.dex.mod + @prof", flat: true, type: { value: "ranged", classification: "weapon" } },
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["bludgeoning"] })],
        },
        visibility: { requireMagic: true },
        range: activityRange({ units: "ft", value: "15", special: "Long range 30 feet" }),
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6" }]);
  }

}
