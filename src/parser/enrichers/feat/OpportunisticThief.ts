import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Humblewood Opportunistic Thief. The Dexterity increase comes from DDB. The steal costs no
 * reaction, so the activity has special activation. Its Sleight of Hand DC is built from the
 * attacker's Dexterity modifier, which the activity cannot read, so the check is rolled from the sheet.
 */
export default class OpportunisticThief extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Opportunistic Theft",
      activationType: "special",
      activationCondition: "A creature fails a melee attack roll against you; make a Dexterity (Sleight of Hand) check against 10 + its Dexterity modifier",
      targetType: "creature",
      targetCount: 1,
      data: {
        duration: durationPatch({ units: "inst", override: true }),
        range: { value: null, units: "spec", special: "The creature that missed you", override: true },
      },
    };
  }

}
