import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Mindmaster's Monocle (The Griffon's Saddlebag: Book Two, attunement by a wizard): you always know
 * whether a creature you can see is concentrating. 10 charges, 1d6 + 4 back at dawn, and DDB's casts
 * of arcane eye (4), detect thoughts (2) and telepathic bond (5) with your spell save DC. A bonus
 * action and 3 charges attempt to break the concentration of a creature you can see within 60 feet
 * (Mental Assault): your Intelligence check contested by its spellcasting ability check. DDB's
 * utility, an action with a 60-foot area, is replaced.
 */
export default class MindmastersMonocle extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const assault = itemCheck("Mental Assault", {
      ability: "int",
      dc: "",
      activationType: "bonus",
      self: true,
      charges: "3",
      condition: "Target a creature you can see within 60 feet that is concentrating on a spell: your Intelligence check is contested by its spellcasting ability check. If you win, its concentration ends",
    });
    // you make the check, against a creature within 60 feet
    foundry.utils.setProperty(assault, "overrides.data.range", { value: "60", units: "ft", special: "", override: true });
    return [assault];
  }

}
