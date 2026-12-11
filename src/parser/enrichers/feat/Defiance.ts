import DDBEnricherData from "../data/DDBEnricherData";
import { consumptionPatch, hitDiceTarget } from "../data/ActivityShapes";

/**
 * LotR Defiance: as a bonus action, spend one Hit Die to heal yourself, rolled as a short rest Hit
 * Die is: the die plus your Constitution modifier.
 */
export default class Defiance extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityDefiafNe0",
      name: "Defiance",
      activationType: "bonus",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "max(0, @consumed.hd + @abilities.con.mod)",
          types: ["healing"],
        }),
        consumption: consumptionPatch({ targets: [hitDiceTarget("largest")], scaling: false }),
      },
    };
  }

}
