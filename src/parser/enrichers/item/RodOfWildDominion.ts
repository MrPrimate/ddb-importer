import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Rod of Wild Dominion (Exploring Eberron): DDB's Advantage on Animal Handling and Survival checks,
 * its speak with animals cast and its once-per-dawn dominate beast cast stand; Dominion's dominate
 * beast lasts up to 1 hour with Wisdom as its spellcasting ability. DDB's parse also made a primary
 * utility lasting an hour.
 */
export default class RodOfWildDominion extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      "Dominate Beast": { duration: durationPatch({ units: "hour", value: "1", special: "Concentration, up to 1 hour", concentration: true }) },
    });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type === "cast" && itemCastSpellName(activity) === "Dominate Beast") {
        foundry.utils.setProperty(activity, "spell.ability", "wis");
      }
    }
  }

}
