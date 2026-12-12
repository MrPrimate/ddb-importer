import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch } from "../data/ActivityShapes";

/**
 * The caster picks the save's ability and the damage type, so the save offers all six abilities
 * and one 6d6 part offers the six types (DDB sends six parts, which would roll them all). The
 * 2d6 per slot level above 1st is missing from DDB's data.
 */
export default class DeleriumOrb extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 6,
          denomination: 6,
          types: ["cold", "fire", "lightning", "necrotic", "psychic", "radiant"],
          scalingMode: "whole",
          scalingNumber: 2,
        }),
      ],
      data: {
        damage: damagePatch({ onSave: "half" }),
        save: activitySave({
          ability: ["str", "dex", "con", "int", "wis", "cha"],
          calculation: "spellcasting",
        }),
      },
    };
  }

}
