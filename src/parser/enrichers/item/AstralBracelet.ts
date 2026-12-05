import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName } from "./_ItemActivities";

/**
 * Astral Bracelets (one record per spell list): a spell cast from the bracelet still needs a
 * Material component that costs 100+ GP, so those casts keep the material property and the rest
 * ignore it as item casts do. Warding Bond's pair of 50 GP rings is the one 100 GP component.
 * Unfurling the bracelet into its sphere form is a free Magic action ("Sphere Form").
 */
export default class AstralBracelet extends DDBEnricherData {

  static COSTLY_MATERIALS = ["Identify", "Legend Lore", "Magic Circle", "Plane Shift", "Scrying", "Warding Bond"];

  override get activity(): IDDBActivityData {
    return {
      name: "Sphere Form",
      activationType: "action",
      activationCondition: "The charges are usable only in sphere form; folding the rings back early is also a Magic action",
      noConsumeTargets: true,
    };
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || !AstralBracelet.COSTLY_MATERIALS.includes(itemCastSpellName(activity))) continue;
      const ignored = (foundry.utils.getProperty(activity, "spell.properties") ?? []) as string[];
      foundry.utils.setProperty(activity, "spell.properties", ignored.filter((property) => property !== "material"));
    }
  }

}
