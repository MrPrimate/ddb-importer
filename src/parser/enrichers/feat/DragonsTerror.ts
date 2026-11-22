import Generic from "./Generic";

/**
 * Cult of the Dragon Initiate's Dragon's Terror (DDB's action). Its text builds a Frightened
 * status effect that, once the action merges into the feat, the feat's linker would also attach to
 * Inspired by Fear; the feat builds Dragon's Terror: Frightened for the save instead.
 */
export default class DragonsTerror extends Generic {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

}
