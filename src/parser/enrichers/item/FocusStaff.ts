import DDBEnricherData from "../data/DDBEnricherData";
import SiegeArtillery from "./_SiegeArtillery";

/**
 * Focus Staff (Exploring Eberron), a Siege Staff model that amplifies an attuned caster's spell: a
 * spell with an attack roll or a save cast through it has five times its range (long range ten
 * times) and twice its area; a single-target spell instead fills a 20-foot-radius sphere, and an
 * attack roll becomes a Dexterity save, half damage and no other effect on a success. The release is
 * a utility describing that; the spell itself is cast as usual. DDB's parse made it a melee weapon
 * attack.
 */
export default class FocusStaff extends SiegeArtillery {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return this.spellRelease(
      "Cast a spell with an attack roll or saving throw through the staff: range x5 (long range x10), area doubled; a single target becomes a 20-foot-radius Sphere, and an attack roll becomes a Dexterity save (half damage and no other effect on a success)",
      "Five times the spell's range, long range ten times",
    );
  }

}
