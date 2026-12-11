import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../../data/ActivityShapes";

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
        target: targetPatch({
          type: "willing",
          count: "1",
          choice: false,
          special: "",
        }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Druid")}.levels`,
          types: ["healing"],
        }),
      },
    };
  }

}
