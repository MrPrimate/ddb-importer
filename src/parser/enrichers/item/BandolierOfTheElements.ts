import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityRange } from "../data/ActivityShapes";

/**
 * Bandolier of the Elements (The Griffon's Saddlebag: Book Two): 6 magic daggers, 1d6 of the
 * missing ones returning at dawn. When you take the Attack action, a bonus action throws one (a
 * dagger's ranged attack, 20/60 feet, with a free hand); a hit deals an extra 1d6 of an element
 * rolled on a d6 (pick the type from the roll) and the dagger vanishes. A missed dagger returns to
 * its sheath: Dagger Returns gives its charge back.
 */
export default class BandolierOfTheElements extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw a Dagger",
      activationType: "bonus",
      activationCondition: "When you take the Attack action, with a free hand. d6 for the extra damage type: 1 acid, 2 cold, 3 fire, 4 lightning, 5 poison, 6 thunder. On a miss the dagger returns (use Dagger Returns)",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        // a flat bonus: the item is not a weapon, so dnd5e has no ability or proficiency for it
        attack: { ability: "", bonus: "@abilities.dex.mod + @prof", flat: true, type: { value: "ranged", classification: "weapon" } },
        damage: {
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@abilities.dex.mod", types: ["piercing"] }),
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison", "thunder"] }),
          ],
        },
        visibility: { requireMagic: true },
        range: activityRange({ units: "ft", value: "20", special: "Long range 60 feet" }),
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const back = itemFeature("Dagger Returns", {
      condition: "When a thrown dagger misses, it reappears in the bandolier",
    });
    back.overrides = {
      ...back.overrides,
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target: "", value: "-1", scaling: { mode: "", formula: "" } }],
    };
    return [back];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6" }]);
  }

}
