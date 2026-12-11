import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { specialActivation } from "../data/ActivityShapes";

/**
 * Amulet of the Planes: the DC 15 Intelligence (Arcana) check to plane shift. The plane shift cast
 * is what a successful check does, so it is a special activation after the check; a failure's
 * random destination is left to the description.
 */
export default class AmuletOfThePlanes extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { check: { ability: "int", associated: ["arc"], dc: { calculation: "", formula: "15" } } },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Plane Shift": {
        activation: specialActivation("After a successful DC 15 check with the amulet"),
      },
    });
  }

}
