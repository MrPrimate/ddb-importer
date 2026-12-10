import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * Circle of the Hive. The invigorated creature regains hit points equal to the druid level; the
 * free reaction movement is left to the activity description.
 */
export default class Honeydrenaline extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Honeydrenaline: Invigorate",
      useActivitySnippet: true,
      activationType: "bonus",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "30", special: "" }),
        target: {
          affects: { count: "1", type: "willing", choice: false, special: "" },
        },
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Druid")}.levels`,
          types: ["healing"],
        }),
      },
    };
  }

}
