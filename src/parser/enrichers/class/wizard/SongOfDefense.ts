import DDBEnricherData from "../../data/DDBEnricherData";
import { rollPatch } from "../../data/ActivityShapes";

export default class SongOfDefense extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "reaction",
      activationCondition: "You take damage whilst Bladesong is active",
      data: {
        roll: rollPatch({ formula: `5 * @scaling`, name: "Damage Reduction" }),
        consumption: {
          "scaling": { "allowed": true, "max": "9" },
          "spellSlot": true,
          "targets": [
            {
              "type": "spellSlots",
              "value": "1",
              "target": "1",
              "scaling": { "mode": "level", "formula": "" },
            },
          ],
        },
      },
    };
  }

}
