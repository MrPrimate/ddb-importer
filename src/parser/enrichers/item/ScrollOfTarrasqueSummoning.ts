import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Scroll of Tarrasque Summoning (Icewind Dale: Rime of the Frostmaiden): reading it as an action
 * calls the tarrasque into a space within 1 mile, hostile to every creature. A creature the DM runs
 * is not summoned here, so the read is a utility that spends the scroll.
 */
export default class ScrollOfTarrasqueSummoning extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Read Scroll",
      type: "utility",
      activationType: "action",
      activationCondition: "The tarrasque appears in an unoccupied space you can see, hostile toward all other creatures; it disappears at 0 hit points",
      addItemConsume: true,
      noTemplate: true,
      targetType: "space",
      data: {
        range: activityRange({ units: "mi", value: "1" }),
        duration: instantDuration(),
      },
    };
  }

}
