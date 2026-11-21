import _OnceStatusRider from "./_OnceStatusRider";

/** Rebuke: Radiant Strike knocks one Huge or smaller creature taking your Radiant damage Prone. */
export default class Rebuke extends _OnceStatusRider {

  override get riderActivity(): string {
    return "Radiant Strike";
  }

  override get riderStatus(): string {
    return "Prone";
  }

  // Prone lasts until the creature stands up
  override get riderExpiry(): T5eEffectExpiry | null {
    return null;
  }

}
