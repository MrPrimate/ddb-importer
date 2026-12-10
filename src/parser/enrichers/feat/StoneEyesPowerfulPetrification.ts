import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Frontiers of Eberron Medusa feat, the "Powerful Petrification" DDB action. The Petrified
 * condition lasts 1 minute on Concentration and is linked to it, so losing Concentration ends it.
 * dnd5e also deletes an expired Concentration effect, and with it every linked effect, so a
 * completed minute would end the petrification too: the "Permanent Petrification" activity
 * applies the lasting Petrified condition, unlinked from Concentration, once the minute is up.
 */
export default class StoneEyesPowerfulPetrification extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Powerful Petrification",
      activationType: "special",
      activationCondition: "A creature Restrained or Paralyzed by your spell or Medusa's Gift fails its save to end the effect by 5 or more",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "A creature Restrained or Paralyzed by your spell or Medusa's Gift" }),
        duration: durationPatch({ units: "minute", value: "1", concentration: true, override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Permanent Petrification",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          generateDuration: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "You maintained Concentration on Powerful Petrification for the full minute",
          },
        },
        overrides: {
          targetType: "creature",
          targetCount: 1,
          noConsumeTargets: true,
          data: {
            range: rangePatch({ units: "spec", special: "The creature you petrified" }),
            // perm stops dnd5e stamping a duration onto the applied effect
            duration: durationPatch({ units: "perm", value: "", concentration: false, override: true }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Powerful Petrification",
        activityMatch: "Powerful Petrification",
        statuses: ["Petrified"],
        options: {
          durationSeconds: 60,
          // the description's end-of-turn save wording is the source condition's, not this one's
          expiry: null,
          description: "Petrified while the medusa concentrates. End the Restrained or Paralyzed effect that led to this. If Concentration lasts the full minute, the medusa applies Permanent Petrification.",
        },
      },
      {
        name: "Permanent Petrification",
        activityMatch: "Permanent Petrification",
        statuses: ["Petrified"],
        options: {
          // null stops the feature text's "1 minute" being parsed onto the lasting condition
          durationSeconds: null,
          expiry: null,
          description: "Petrified until Greater Restoration or similar magic ends the condition.",
        },
      },
    ];
  }

}
