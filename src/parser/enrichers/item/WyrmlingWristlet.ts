import SRDSummonItem from "./SRDSummonItem";
import { itemUses } from "./_ItemActivities";

/**
 * Wyrmling Wristlet (The Griffon's Saddlebag: Book Two): a bracelet of 1d6 + 3 beads (9, the roll at
 * its maximum, as uses with no recovery). An action throws one up to 30 feet to summon a wyrmling of
 * its color for an hour (the SRD summon table's entry, which this extends: one profile per color,
 * one use per bead). The last bead spent, the wristlet becomes nonmagical.
 */
export default class WyrmlingWristlet extends SRDSummonItem {

  override get override(): IDDBOverrideData {
    return itemUses(this, "9");
  }

}
