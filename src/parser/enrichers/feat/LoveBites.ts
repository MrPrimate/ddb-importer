import _OnceStatusRider from "./_OnceStatusRider";

/**
 * Love Bites: Endearing Pain charms the creature you damaged until the start of your next turn.
 * Damage from you or your allies also ends it, which only midi-qol's isDamaged expiry could
 * track, so the description carries that.
 */
export default class LoveBites extends _OnceStatusRider {

  override get riderActivity(): string {
    return "Endearing Pain";
  }

  override get riderStatus(): string {
    return "Charmed";
  }

  override get riderDescription(): string | null {
    return "Charmed until the start of the charmer's next turn, or until the charmer or their allies damage this creature.";
  }

}
