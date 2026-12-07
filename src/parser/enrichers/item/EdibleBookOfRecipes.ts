import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemFeature, itemHeal, setItemCastDetails } from "./_ItemActivities";

/**
 * Edible Book of Recipes (The Griffon's Saddlebag: Book One): a minute writing a simple recipe makes a
 * page that nourishes as a meal (Write a Recipe). A complex recipe, eaten as a Magic action, raises
 * the eater's Hit Point maximum by 1d10 + its Proficiency Bonus and heals as much until a Long Rest,
 * once per 24 hours (Eat a Complex Recipe: the heal, the maximum by hand). Removing the last page or
 * rebinding the book rolls 1d20 (Last Page); on a 1 it burns, and a minute later becomes a heroes'
 * feast (DDB's cast, free).
 */
export default class EdibleBookOfRecipes extends DDBEnricherData {

  static FEAST = "Last Page rolls a 1: a minute after the book burns, its remains become the feast";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Write a Recipe",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Write a simple recipe on a page: eating it as a Magic action nourishes you as a meal. A complex recipe takes at least 10 minutes",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Eat a Complex Recipe", DDBEnricherData.basicDamagePart({ customFormula: "1d10 + @prof", types: ["healing"] }), {
        activationType: "action",
        condition: "Eat a page with a complex recipe (another creature fed a page uses its own Proficiency Bonus): your Hit Point maximum also rises by the amount healed until you finish a Long Rest (by hand), and you can repeat a save to end the Poisoned condition or a magical contagion. Once every 24 hours per creature",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemFeature("Last Page", {
        activationType: "special",
        condition: "You remove the last page or try to rebind the book: on a 1 it bursts into flame, and after 1 minute its remains become a heroes' feast. Otherwise it can be rebound with fine paper (5 GP a page)",
        roll: { formula: "1d20", name: "Last Page" },
      }),
      ...castFallbacks([{ spell: "Heroes' Feast", activationType: "special", condition: EdibleBookOfRecipes.FEAST }]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Heroes' Feast": { activation: { type: "special", value: null, condition: EdibleBookOfRecipes.FEAST } },
    });
    dropCastFallbacks(this, ["Heroes' Feast"]);
  }

}
