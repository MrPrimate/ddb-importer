import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../../data/ActivityShapes";

/** Obojima paladin: a bonus action heals up to twice your Charisma modifier (minimum 2) creatures within 30 feet for 2d6 each. */
export default class BlessedPool extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "30", override: true }),
        target: targetPatch({
          type: "creature",
          count: "max(2, 2 * @abilities.cha.mod)",
          choice: true,
          override: true,
        }),
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["healing"] }),
      },
    };
  }

}
