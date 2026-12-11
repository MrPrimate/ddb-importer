import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Chain (2024): as a Utilize action, wrap it around an unwilling creature within 5 feet that is
 * Grappled, Incapacitated or Restrained with a DC 13 Strength (Athletics) check (Restrained while its
 * legs are bound); it escapes with a DC 18 Dexterity (Acrobatics) check as an action, and the chain
 * bursts on a DC 20 Strength (Athletics) check as an action. The official item's three checks, in place
 * of DDB's utility and its two escape checks.
 */
export default class Chain extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const wrap = itemCheck("Wrap Chain Check", {
      ability: "str",
      skill: "ath",
      dc: "13",
      condition: "A Utilize action: an unwilling creature within 5 feet that is Grappled, Incapacitated or Restrained; it is Restrained while its legs are bound",
    });
    foundry.utils.setProperty(wrap, "overrides.data.range", { value: "5", units: "ft", special: "", override: true });
    foundry.utils.setProperty(wrap, "build.targetOverride.affects.special", "Has the Grappled, Incapacitated, or Restrained condition");
    return [
      wrap,
      // the bound creature rolls it, as the official item's self check
      itemCheck("Escape Check", { ability: "dex", skill: "acr", dc: "18", condition: "The bound creature, as an action", self: true }),
      itemCheck("Burst Chain Check", { ability: "str", skill: "ath", dc: "20", self: true }),
    ];
  }

  // DDB's use belonged to its utility, which the checks replace; nothing spends it
  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "" }) };
  }

}
