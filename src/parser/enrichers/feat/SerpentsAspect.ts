import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave } from "../data/ActivityShapes";

/**
 * Northlands Greater Blessing of Jormungandr, the "Serpent's Aspect" DDB action: up to Proficiency
 * Bonus creatures within 30 feet make a Wisdom save against 8 + Charisma + Proficiency Bonus (DDB
 * reads Wisdom) or are Frightened for a minute, repeating the save at the end of each turn.
 */
export default class SerpentsAspect extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      activationType: "action",
      targetType: "creature",
      targetCount: "@prof",
      targetChoice: true,
      addItemConsume: true,
      data: {
        save: activitySave({ ability: ["wis"], calculation: "cha" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Serpent's Aspect: Frightened",
        activityMatch: "Serpent's Aspect",
        statuses: ["Frightened"],
        options: { durationSeconds: 60, description: "Frightened for 1 minute; repeats the save at the end of each of its turns." },
      },
    ];
  }

}
