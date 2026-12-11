import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacerData } from "../data/RegionBuilders";
import { activityActivation, activitySave, durationPatch, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Drinking the potion rolls nothing: it places a 20-foot emanation on the drinker for 10 minutes
 * that applies the stock Silenced effect, as the Silence spell does. The ink spit is only
 * available at heightened potency, so it is a separate save that spends nothing.
 */
export default class SilenceOfTheDrowned extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return regionPlacerData("Drink", {
      template: { type: "radius", size: "20" },
      activationType: "bonus",
      duration: durationPatch({ units: "minute", value: "10" }),
      consume: true,
      behaviors: [
        DDBEnricherData.BehaviorHelper.applyEffect({
          effects: DDBEnricherData.SRDEffects.spell("silenced"),
        }),
      ],
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Spit Ink", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          saveOverride: activitySave({ ability: ["dex"], dc: "13" }),
          activationOverride: activityActivation({
            type: "bonus",
            condition: "Heightened Potency, while the potion lasts",
          }),
          targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
          rangeOverride: rangePatch({ units: "ft", value: "30", override: true }),
        },
        overrides: { noConsumeTargets: true, noTemplate: true },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blinded by Ink",
        activityMatch: "Spit Ink",
        statuses: ["Blinded"],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Blinded until the start of the spitter's next turn. A creature that saves is immune to the ink for 24 hours.",
        },
      },
    ];
  }

}
