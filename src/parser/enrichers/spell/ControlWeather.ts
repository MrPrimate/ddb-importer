import DDBEnricherData from "../data/DDBEnricherData";

export default class ControlWeather extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  // no range override: the spell's own Self range (its 5 miles is the area, as DDB and the official
  // spell have it), so an item cast that sets a range (the Ythryn Mythallar's 50 miles, written to the
  // cast spell's system.range) reaches the activity
  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
    };
  }

}
