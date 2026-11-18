import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heliana's Spray 'n' Pray, the "Spray 'n' Pray: Reload" DDB action: reloading a firearm or
 * tommybow takes a bonus action or an action; DDB sends an action.
 */
export default class SprayNPrayReload extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "Or an action",
    };
  }

}
