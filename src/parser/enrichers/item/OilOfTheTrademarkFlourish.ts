import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Oil of the Trademark Flourish (Obojima: Tales from the Tall Grass): applied to an object, it gives
 * the object a signature sound whenever it is used, permanently unless removed as a curse. Apply
 * targets the object (the parse targeted a creature).
 */
export default class OilOfTheTrademarkFlourish extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Apply",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "The object makes the signature sound you assign whenever it is used; removed only as a curse is",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
