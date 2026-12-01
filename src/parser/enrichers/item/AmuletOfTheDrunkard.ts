import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Amulet of the Drunkard (Explorer's Guide to Wildemount): while wearing it, drinking a pint of
 * beer, ale, mead or wine can restore 4d4 + 4 hit points, once per dawn (DDB's use).
 */
export default class AmuletOfTheDrunkard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "When you drink a pint of beer, ale, mead, or wine while wearing the amulet",
      targetSelf: true,
      rangeSelf: true,
    };
  }

}
