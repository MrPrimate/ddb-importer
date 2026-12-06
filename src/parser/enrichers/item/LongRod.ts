import DDBEnricherData from "../data/DDBEnricherData";
import SiegeArtillery from "./_SiegeArtillery";

/**
 * Long Rod (Exploring Eberron), a portable Siege Staff: five Magic actions set it up or tear it down,
 * then it is primed, aimed and released like a Siege Staff. A spell with an attack roll or a save cast
 * through it has three times its range (long range six times) and half again its area; a
 * single-target spell instead fills a 10-foot-radius sphere, and an attack roll becomes a Dexterity
 * save, half damage and no other effect on a success. DDB's parse made it a melee weapon attack.
 */
export default class LongRod extends SiegeArtillery {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return this.spellRelease(
      "Cast a spell with an attack roll or saving throw through the rod: range x3 (long range x6), area x1.5; a single target becomes a 10-foot-radius Sphere, and an attack roll becomes a Dexterity save (half damage and no other effect on a success)",
      "Three times the spell's range, long range six times",
    );
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [SiegeArtillery.setUp()];
  }

}
