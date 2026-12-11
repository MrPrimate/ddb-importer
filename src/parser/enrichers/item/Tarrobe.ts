import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation, activityActivation, activityRoll } from "../data/ActivityShapes";

/**
 * Tarrobe: the item parse reads the robe's 7 charges and its grease and mireball costs; create or
 * destroy oil (2 charges) is create or destroy water making oil, whose name the parse cannot match.
 * The legendary robe raises the charges to 12, regaining 1d8 + 4 at dawn, and adds bone cage and
 * conjure elemental (a tar elemental only) at 5 charges each, on the robe's DC 15 and +7 to hit.
 * Spell Reflection rolls a d8, reflecting on an 8 (a 7 or 8 for the legendary robe).
 */
export default class Tarrobe extends DDBEnricherData {

  static LEGENDARY_SPELLS = ["Bone Cage", "Conjure Elemental"];

  static OIL_SPELL = "Create or Destroy Water";

  get #isLegendary(): boolean {
    return this.ddbName.includes("(Legendary)");
  }

  // the parse's description utility is Spell Reflection, which spends no charge
  override get activity(): IDDBActivityData {
    const reflect = this.#isLegendary ? "On a 7 or 8" : "On an 8";
    return {
      name: "Spell Reflection",
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: `When targeted by magic missile, a line spell or a spell that requires a ranged attack roll. ${reflect} you are unaffected and the spell is reflected back at its caster`,
      data: {
        roll: activityRoll({ formula: "1d8", name: "Spell Reflection" }),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.#isLegendary) return null;
    return itemUses(this, "12", [{ period: "dawn", type: "formula", formula: "1d8 + 4" }]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const water = shipped.includes(Tarrobe.OIL_SPELL) ? [] : [itemCast(Tarrobe.OIL_SPELL, { charges: 2 })];
    if (!this.#isLegendary) return water;
    return [
      ...water,
      ...Tarrobe.LEGENDARY_SPELLS
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 5, dc: 15, attack: 7 })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      [Tarrobe.OIL_SPELL]: { activation: actionActivation("Creates or destroys oil instead of water") },
      // 2014 conjure elemental takes a minute, 2024 an action
      "Conjure Elemental": {
        activation: activityActivation({
          type: this.is2014 ? "minute" : "action",
          value: 1,
          condition: "A tar elemental only",
        }),
      },
    });
  }

}
