import Generic from "./Generic";

/**
 * Northlands Ice Mastery. Fimbulwinter's Grasp is the `FimbulwintersGrasp` action, whose "Coated in
 * Ice" applies the Restrained condition; the status the parser reads from the feat's description is
 * dropped (the action drops its own copy).
 */
export default class IceMastery extends Generic {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

}
