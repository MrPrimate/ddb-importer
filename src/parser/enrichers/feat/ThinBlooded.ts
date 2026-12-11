import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Thin-blood Blood Point pool: Kindred Vitae grants Proficiency Bonus minus
 * one points (DDB models this as useProficiencyBonus with a -1 operand the
 * default parser ignores). Points return via feeding, not rests.
 */
export default class ThinBlooded extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          uses: limitedUses({
            max: "@prof - 1",
          }),
        },
      },
    };
  }

}
