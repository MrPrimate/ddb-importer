import SRDSummonItem from "./SRDSummonItem";

/**
 * Figurine of Wondrous Power (Jeweled Panther) (D&D: World of Warcraft): becomes a Large panther with
 * a Fly Speed of 30 feet: the SRD summon table's Panther, which this extends to summon it Large. The
 * Fly Speed is added by hand.
 */
export default class JeweledPantherFigurine extends SRDSummonItem {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      data: { ...activity.data, creatureSizes: ["lg"] },
    };
  }

}
