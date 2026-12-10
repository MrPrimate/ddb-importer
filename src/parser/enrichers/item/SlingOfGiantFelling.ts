import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Sling of Giant Felling (The Book of Many Things): when you hit a Giant with a ranged attack, the
 * parsed DC 18 Constitution save or prone. The parse's bare "Save" is named and given its trigger.
 */
export default class SlingOfGiantFelling extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        for (const activity of Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
          if (activity.type !== "save") continue;
          activity.name = "Giant Felling";
          activity.activation = { type: "special", value: null, condition: "When you hit a Giant with a ranged attack roll using the sling", override: true } as I5eActivity["activation"];
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

}
