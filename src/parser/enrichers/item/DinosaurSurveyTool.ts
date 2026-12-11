import DDBEnricherData from "../data/DDBEnricherData";
import { activityCheck } from "../data/ActivityShapes";

interface ISurveyTool {
  ability: string;
  skill: string;
  dc: string;
  condition: string;
}

/**
 * The surveying tools of Dr Dhrolin's Dictionary of Dinosaurs (Analysis Tools, Excavator's Tools,
 * Research Scrolls, Survivalist's Kit): a qualifying check can use the tool's own low DC in place of
 * the check's. DDB keys each check to a tool dnd5e does not have, so its card offers no roll; the
 * check here is the skill the text names, at the tool's DC.
 */
export default class DinosaurSurveyTool extends DDBEnricherData {

  static TOOLS: Record<string, ISurveyTool> = {
    "Analysis Tools": {
      ability: "int",
      skill: "inv",
      dc: "8",
      condition: "An Investigation check of an object small enough to fit in your hand: you can use the tool's DC in place of the check's",
    },
    "Excavator's Tools": {
      ability: "str",
      skill: "",
      dc: "5",
      condition: "Extracting fossils or gemstones from rock: on a success their value increases by 20%",
    },
    "Research Scrolls": {
      ability: "int",
      skill: "his",
      dc: "8",
      condition: "A History check to recall information about an animal, plant or natural feature (geographical or geological): you can use the tool's DC in place of the check's",
    },
    "Survivalist's Kit": {
      ability: "wis",
      skill: "med",
      dc: "8",
      condition: "A Medicine check in a Forest, Jungle, Island or Swamp environment: you can use the kit's DC in place of the check's",
    },
  };

  get tool(): ISurveyTool | undefined {
    return DinosaurSurveyTool.TOOLS[this.ddbName.replace(/’/g, "'")];
  }

  override get type(): IDDBActivityType | null {
    return this.tool ? DDBEnricherData.ACTIVITY_TYPES.CHECK : null;
  }

  override get activity(): IDDBActivityData | null {
    const tool = this.tool;
    if (!tool) return null;
    return {
      name: "Use the Tool",
      activationType: "special",
      activationCondition: tool.condition,
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        check: activityCheck({ ability: tool.ability, associated: tool.skill ? [tool.skill] : [], dc: tool.dc }),
      } as Partial<I5eActivity>,
    };
  }

}
