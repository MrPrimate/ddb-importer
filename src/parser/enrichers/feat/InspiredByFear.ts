import Generic from "./Generic";

/**
 * Cult of the Dragon Initiate's Inspired by Fear (DDB's action). Its text names the Frightened
 * condition, which the parser would build as a status effect linked to this activity; the
 * Frightened belongs to Dragon's Terror's save, which keeps its own.
 */
export default class InspiredByFear extends Generic {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

}
