import _OnceStatusRider from "./_OnceStatusRider";

/** Putrefy: Necrosis poisons one creature taking your Necrotic damage until the start of your next turn. */
export default class Putrefy extends _OnceStatusRider {

  override get riderActivity(): string {
    return "Necrosis";
  }

  override get riderStatus(): string {
    return "Poisoned";
  }

}
