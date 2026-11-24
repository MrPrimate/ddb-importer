import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * "Choose an Artisan's Tool or Herbalism Kit": one effect per tool, each adding 1d6 to that tool's
 * checks, so the cast's card applies the chosen one. dnd5e has no Utilize-action filter, so the
 * bonus covers every check with the tool.
 */
export default class Magecraft extends DDBEnricherData {

  static tools(): { name: string; key: string }[] {
    const tools = DICTIONARY.actor.proficiencies
      .filter((p) => p.type === "Tool" && p.baseTool && (p.toolType === "art" || p.baseTool === "herb"));
    const seen = new Set<string>();
    return tools.filter((tool) => {
      if (seen.has(tool.baseTool!)) return false;
      seen.add(tool.baseTool!);
      return true;
    }).map((tool) => ({ name: tool.name, key: tool.baseTool! }));
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetSelf: true,
      data: {
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return Magecraft.tools().map((tool) => ({
      name: `Magecraft: ${tool.name}`,
      activityMatch: "Cast",
      options: {
        durationSeconds: 60,
      },
      changes: [
        DDBEnricherData.ChangeHelper.addChange("1d6", 20, `system.tools.${tool.key}.roll.bonus`),
      ],
    }));
  }

}
