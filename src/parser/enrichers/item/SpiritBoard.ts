import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spirit Board: 3 charges, 1 back at dawn, spent by DDB's casts (augury 1, commune 3), the official
 * item's shape. The parsed description utility is kept but spends nothing, so it cannot drain a charge
 * meant for a cast.
 */
export default class SpiritBoard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }
}
