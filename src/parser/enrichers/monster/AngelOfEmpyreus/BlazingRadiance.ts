import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Blazing Radiance: DDB prints "take 35 10d6 fire and 35 (10d6) radiant damage", and the parser
 * reads only the parenthesised radiant dice, so the fire half is added back.
 */
export default class BlazingRadiance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, type: "fire" }),
            DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, type: "radiant" }),
          ],
        }),
      },
    };
  }

}
