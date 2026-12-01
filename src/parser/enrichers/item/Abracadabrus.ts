import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Abracadabrus (Icewind Dale: Rime of the Frostmaiden): a chest with 20 charges, regaining 1d20 at
 * dawn. An action touching the closed lid spends a charge to fill the empty chest with nonmagical
 * objects worth 1 gp or less in total. When the last charge is spent, a d20 roll of 1 leaves it an
 * ordinary chest.
 */
export default class Abracadabrus extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Conjure Objects",
      activationCondition: "Touch the closed lid and name nonmagical objects worth 1 gp or less in total that fit inside the empty chest",
      // the chest fills itself: no creature is targeted
      targetSelf: true,
      noTemplate: true,
      data: {
        // conjured food spoils after 24 hours and gems vanish after 1 minute: the description says so
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = lastChargeCheck();
    return [{
      ...check,
      overrides: {
        ...check.overrides,
        activationCondition: "After spending the last charge; on a 1, the chest loses its magic and becomes an ordinary chest",
        data: {
          ...check.overrides?.data,
          duration: { value: "", units: "inst", special: "", override: true },
        },
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "20", [{ period: "dawn", type: "formula", formula: "1d20" }]);
  }

}
