import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Pride Silk (Explorer's Guide to Wildemount): a trade good sold by the square yard. DDB types it
 * as a consumable with one use, so its parsed utility would mark the cloth spent; it has no
 * activity and no uses. The outfit made of it is its own record.
 */
export default class PrideSilk extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "", autoDestroy: false }),
    };
  }

}
