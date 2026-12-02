import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Rope (2024): tying a knot is a Utilize action and a DC 10 Dexterity (Sleight of Hand) check; the rope
 * bursts on a DC 20 Strength (Athletics) check; a bound creature escapes with a DC 15 Dexterity
 * (Acrobatics) check as an action. The official item's three checks, in place of DDB's utility and
 * its two escape checks (the Athletics one was the burst).
 */
export default class Rope extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Tie Knot", {
        ability: "dex",
        skill: "slt",
        dc: "10",
        condition: "A Utilize action; an unwilling creature can be bound only while Grappled, Incapacitated or Restrained, and is Restrained while its legs are bound",
        self: true,
        charges: "1",
      }),
      itemCheck("Burst Rope", { ability: "str", skill: "ath", dc: "20", self: true }),
      // the bound creature rolls it, as the official item's self check
      itemCheck("Escape Check", { ability: "dex", skill: "acr", dc: "15", condition: "The bound creature, as an action", self: true }),
    ];
  }

}
