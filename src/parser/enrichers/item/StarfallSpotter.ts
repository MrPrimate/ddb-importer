import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The Magus Class. Charges cast Magic Missile (1) or Fireball (4, save DC 15); both deal Radiant
 * damage instead of their normal type, which the cast activity cannot change, so pick Radiant on
 * the spell's damage roll. The casts are DDB's item spells or the ones read from the description;
 * charges and dawn recovery come from DDB.
 */
export default class StarfallSpotter extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

}
