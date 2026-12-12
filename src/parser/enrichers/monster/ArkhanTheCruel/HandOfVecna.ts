import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * "The Hand of Vecna has 8 charges and regains 1d4 + 4 expended charges daily at dawn. Arkhan can
 * cast the following spells from the hand by expending the specified number of charges": the
 * charges become the feature's uses. Arkhan's stat block carries no copy of the spells, so they are
 * cast by hand and their charges spent from the uses.
 */
export default class HandOfVecna extends _MonsterFeatureSupport {

  get charges(): { max: string; regain: string } | null {
    if (!(/\bcast the following spells from\b[^.]*\bby expending\b/i).test(this.text)) return null;
    const match = (/\bhas (\d+) charges and regains (\d+d\d+(?: ?\+ ?\d+)?) expended charges daily at dawn\b/i).exec(this.text);
    return match ? { max: match[1], regain: match[2] } : null;
  }

  override get override(): IDDBOverrideData | null {
    const charges = this.charges;
    if (!charges) return null;
    return {
      uses: limitedUses({
        max: charges.max,
        period: "dawn",
        type: "formula",
        formula: charges.regain,
      }),
    };
  }

}
