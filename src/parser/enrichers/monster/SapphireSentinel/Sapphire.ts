import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * "The sapphire has 3 charges. As an action, the golem can expend 1 charge to cast dispel magic ...
 * it regains 1d3 expended charges daily at dawn": the charges become the feature's uses and the
 * action spends one. The golem's stat block carries no copy of the spell, so it is cast by hand.
 */
export default class Sapphire extends _MonsterFeatureSupport {

  get charges(): { max: string; regain: string } | null {
    const max = (/\bhas (\d+) charges\b/i).exec(this.text);
    const regain = (/\bregains (\d+d\d+(?: ?\+ ?\d+)?) expended charges daily at dawn\b/i).exec(this.text);
    if (!max || !regain || !(/\bexpend 1 charge to cast\b/i).test(this.text)) return null;
    return { max: max[1], regain: regain[1] };
  }

  override get activity(): IDDBActivityData | null {
    return this.charges ? { addItemConsume: true } : null;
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
