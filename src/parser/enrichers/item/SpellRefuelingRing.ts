import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Spell-Refueling Ring: once per dawn (DDB's use), a Bonus Action recovers one expended spell slot of
 * level 3 or lower. As on the official item the activity also gives back a level 1 slot, raised a level
 * per scaling step: the usage dialog offers scaling values 1 to the max (the first is no increase), so
 * a max of 3 reaches level 3.
 */
export default class SpellRefuelingRing extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    // DDB's own name: another item a character nicknamed "Spell-Refueling Ring" gains nothing
    if (foundry.utils.getProperty(this.ddbParser, "ddbName") !== "Spell-Refueling Ring") return null;
    return {
      data: {
        range: selfRange(),
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
        duration: instantDuration(),
        consumption: {
          scaling: { allowed: true, max: "3" },
          targets: [
            { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
            { type: "spellSlots", target: "1", value: "-1", scaling: { mode: "level", formula: "" } },
          ],
        },
      },
    };
  }

}
