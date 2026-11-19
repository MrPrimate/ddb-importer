import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Faster Crafting, the "Short Rest Crafting" DDB action: crafting an item from the Fast Crafting table during a Short Rest. */
export default class ShortRestCrafting extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "shortRest",
      activationCondition: "Craft an item from the Fast Crafting table; it lasts until the end of the day",
    };
  }

}
