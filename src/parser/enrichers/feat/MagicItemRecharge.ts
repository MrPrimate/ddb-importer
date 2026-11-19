import DDBEnricherData from "../data/DDBEnricherData";

/** Valda's Spire Player Pack 2 Magitechnician, the "Magic Item Recharge" DDB action: once per Long Rest, finishing a Short Rest recharges a magic item as if it were dawn. */
export default class MagicItemRecharge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "shortRest",
      activationCondition: "Recharge a magic item as if it were the next dawn",
    };
  }

}
