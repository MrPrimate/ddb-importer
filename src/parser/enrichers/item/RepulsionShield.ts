import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Repulsion Shield (Eberron: Forge of the Artificer): DDB's +1 shield with 4 charges (1d4 at dawn) and
 * its reaction spending one. As on the official item the reaction targets the attacker, with DDB's
 * trigger in its condition; the 15-foot push is by hand.
 */
export default class RepulsionShield extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    // DDB's own name: another item a character nicknamed "Repulsion Shield" gains nothing
    if (foundry.utils.getProperty(this.ddbParser, "ddbName") !== "Repulsion Shield") return null;
    return {
      name: "Repulse",
      activationType: "reaction",
      activationCondition: "A Large or smaller creature within 5 feet of you hits you with a melee attack roll; push it up to 15 feet straight away",
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The attacker",
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

}
