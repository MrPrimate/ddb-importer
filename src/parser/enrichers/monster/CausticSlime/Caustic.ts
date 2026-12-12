import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, targetPatch } from "../../data/ActivityShapes";

/**
 * Caustic: DDB prints the damage as "2 1d4 points of acid damage", which the parser does not read,
 * so the save deals 1d4 acid on a failure. The save is made by the one creature that touched or
 * hit the slime, not an area around it.
 */
export default class Caustic extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["acid"] })],
        }),
        target: targetPatch({ type: "creature", count: "1" }),
      },
    };
  }

}
