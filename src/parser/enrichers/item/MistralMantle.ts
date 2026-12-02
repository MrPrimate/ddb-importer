import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, ownUseCasts } from "./_ItemActivities";

/**
 * Mistral Mantle (Bigby Presents: Glory of the Giants): resistance to cold damage (DDB's). When you
 * move within 5 feet of a creature, its wind can buffet it (once per creature per turn): DC 14
 * Dexterity save or 1d6 cold and Prone (the parsed save, retimed to the move). Invoking the rune
 * casts sleet storm (DC 14) once per dawn; its area is not difficult terrain for you and you see
 * through it, which the cast's condition says.
 */
export default class MistralMantle extends DDBEnricherData {

  static CASTS = [{
    spell: "Sleet Storm",
    dc: 14,
    activation: { type: "action" as const, value: 1, condition: "The storm's area is not difficult terrain for you, and you can see through it" },
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, MistralMantle.CASTS);
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Mistral Mantle: Prone",
      activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
      statuses: ["Prone"],
      options: { transfer: false },
    }];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, MistralMantle.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Buffeting Wind";
          activity.activation = { type: "special", value: null, condition: "You move within 5 feet of a creature (once per creature per turn)", override: true } as I5eActivity["activation"];
          activity.range = { value: "5", units: "ft", special: "", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "consumption.targets", []);
          foundry.utils.setProperty(activity, "damage.onSave", "none");
          // the parser's own save is not hidden on an unattuned item, as the enricher's activities are
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          foundry.utils.setProperty(activity, "duration", { value: "", units: "inst", special: "", override: true });
        }
      },
    };
  }

}
