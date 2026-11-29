import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Mizzium Apparatus (Guildmasters' Guide to Ravnica): an arcane focus (DDB's property) through
 * which you can try a spell from your class's list that you don't know or have prepared, spending
 * a slot as normal: an Intelligence (Arcana) check against DC 10 + twice the slot's level (10 for a
 * cantrip) casts it, and a failure casts a random spell of the slot's level from the item's tables
 * (no effect for a cantrip). The DC follows the slot, so it is left blank. The description
 * utility stays beside the check.
 */
export default class MizziumApparatus extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = itemCheck("Cast an Unknown Spell", {
      ability: "int",
      skill: "arc",
      dc: "",
      activationType: "special",
      condition: "Before resolving a spell you don't know or have prepared: DC 10 + twice the slot's level (10 for a cantrip); on a failure roll on the item's table",
    });
    // the caster makes the check (dnd5e rolls a check for the card's selected actors)
    foundry.utils.setProperty(check, "build.targetOverride", { override: true, affects: { count: "", type: "self" }, template: {} });
    foundry.utils.setProperty(check, "overrides.data", {
      range: { value: null, units: "self", special: "", override: true },
      duration: { value: "", units: "inst", special: "", override: true },
    });
    return [check];
  }

}
