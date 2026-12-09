import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Hag Eye: 3 charges back at dawn, spent by DDB's darkvision and see invisibility casts (1 each), the
 * official item's shape. The parsed description utility is kept but spends nothing, so it cannot
 * drain a charge meant for a cast.
 */
export default class HagEye extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }
}
