import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Staff of Adornment: the official item is only its quarterstaff attack, which is instantaneous; the
 * text parse read a duration for it from the floating objects' description.
 */
export default class StaffOfAdornment extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { duration: { value: "", units: "inst" } } };
  }

}
