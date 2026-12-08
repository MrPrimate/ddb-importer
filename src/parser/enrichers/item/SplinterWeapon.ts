import DDBEnricherData from "../data/DDBEnricherData";
import { weaponStrike } from "./_ItemActivities";

/**
 * The Splinter bows and crossbows (Obojima: Tales from the Tall Grass): the weapon can split its
 * ammunition to target two creatures within 10 feet of each other with one attack roll; if it hits at
 * least one, damage is rolled once and each target takes half of it, rounded down. Split Shot is that
 * attack beside the weapon's own: the weapon's damage against two creatures, halved for each target in
 * the damage card's multiplier, as dnd5e rolls one damage for the card. Reached through exact
 * NAME_HINTS for the five weapons, so the Splinter Bow family root is left as parsed.
 */
export default class SplinterWeapon extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shot = weaponStrike("Split Shot", {
      parts: [],
      condition: "Two creatures within 10 feet of each other, one attack roll for both. If it hits at least one, roll damage once: each target takes half, rounded down (apply it at x1/2; with Midi-QOL, turn off its automatic damage application before rolling and apply it by hand)",
    });
    // Midi's per-target attack setting would roll one attack per target; the shot is one roll
    foundry.utils.setProperty(shot, "overrides.data.attackRollPerTarget", "never");
    foundry.utils.setProperty(shot, "overrides.data.target", {
      override: true,
      affects: { type: "creature", count: "2", choice: false, special: "Two creatures within 10 feet of each other" },
      template: { contiguous: false, type: "", size: "", units: "ft", count: "" },
    });
    return [shot];
  }

}
