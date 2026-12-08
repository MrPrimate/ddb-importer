import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Masquerade Tattoo (Tasha's Cauldron of Everything): reshaping the tattoo (Fluid Ink) is a bonus
 * action at will; casting disguise self from it (DC 13 to discern the disguise) is once per dawn and
 * spends the item's use. The parser spent the use on the reshaping too.
 */
export default class MasqueradeTattoo extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Fluid Ink",
      activationType: "bonus",
      activationCondition: "Shape the tattoo into any color or pattern and move it anywhere on your skin; it is always obviously a tattoo",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override async cleanup(): Promise<void> {
    // the DC is for the Intelligence (Investigation) check, which the cached spell takes from the cast (`fixCastCheckDC`)
    setItemCastDetails(this.data, {
      "Disguise Self": { dc: 13, activation: { type: "action", value: 1, condition: "DC 13 to discern the disguise" } },
    });
  }

}
