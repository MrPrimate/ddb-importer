import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Waning Moon (Flee, Mortals!): a +1 longbow dealing an extra 2d6 force to a creature that can't
 * see you, which DDB ships as a restricted modifier the parser builds as a "Restriction:" attack.
 * Once per dusk (DDB's use), a hit can turn you invisible for 1 minute as you take the Hide action.
 * The parse put that minute on both attacks, and left the bow's own damage off the "Restriction:"
 * attack, as it only reads "takes an extra" as extra damage on a hit.
 */
export default class WaningMoon extends DDBEnricherData {

  static VANISH = "Vanish";

  override get activity(): IDDBActivityData {
    return {
      additionalDamageIncludeBase: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(WaningMoon.VANISH, {
        condition: "When you hit a target with an attack made with the bow: you also take the Hide action",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Waning Moon: Invisible",
        activityMatch: WaningMoon.VANISH,
        statuses: ["Invisible"],
        daeSpecialDurations: ["1Attack", "1Spell"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You are invisible for 1 minute. The invisibility ends early if you attack, cast a spell, or manifest a power; without midi-qol, remove it then.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // the dusk use spent in Foundry survives a re-import
      retainUseSpent: true,
      func: ({ enricher }) => {
        // the extra force damage is the bow's magic; dnd5e leaves attacks visible without it
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type === "attack" && activity.name?.startsWith("Restriction:")) {
            foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          }
        }
      },
    };
  }

}
