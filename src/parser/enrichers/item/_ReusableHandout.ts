import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * A mundane book, recipe or device record DDB sends as untagged Adventuring Gear, which the parser
 * makes a one-use trinket whose parsed activities spend that use. Reading a recipe or a tome does not
 * use it up, so the activities spend nothing and the item has no uses.
 */
export default class ReusableHandout extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "", autoDestroy: false }) };
  }

}
