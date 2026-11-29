import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Inquisitive's Goggles (Wayfinder's Guide to Eberron): with the Mark of Finding, your Intuition die
 * adds to Wisdom (Insight) checks (by hand), and examining an object you can make a Wisdom
 * (Perception) check (DC 13 + the days since the last living creature touched it, left for the GM)
 * to identify its aura. The parse read the days as a duration and aimed the utility at a creature;
 * it is a plain description utility beside the check.
 */
export default class InquisitivesGoggles extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: { duration: { value: "", units: "", special: "", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = itemCheck("Read an Aura", {
      ability: "wis",
      skill: "prc",
      dc: "",
      activationType: "special",
      condition: "When you examine an object (touching it): DC 13 + the days since the last living creature touched it",
    });
    // the wearer makes the check (dnd5e rolls a check for the card's selected actors)
    foundry.utils.setProperty(check, "build.targetOverride", { override: true, affects: { count: "", type: "self" }, template: {} });
    foundry.utils.setProperty(check, "overrides.data", {
      range: { value: null, units: "self", special: "", override: true },
      duration: { value: "", units: "inst", special: "", override: true },
    });
    return [check];
  }

}
