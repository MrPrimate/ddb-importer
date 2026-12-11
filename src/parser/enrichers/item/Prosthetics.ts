import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Prosthetics (Grim Hollow): while a creature with a Grievous Wound wears a Prosthetic that replaces
 * the lost or wounded body part, it ignores that wound's penalties. Worn gear, not used up, so DDB's
 * single use and its cost are cleared and the activity is a reminder; the Grievous Wound rules are
 * by hand.
 */
export default class Prosthetics extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Wear Prosthetic",
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "While worn in place of the lost or wounded body part, you ignore that Grievous Wound's penalties",
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "self",
          count: "",
          template: templatePatch({ contiguous: false, type: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: limitedUses({ max: "" }) } } };
  }

}
