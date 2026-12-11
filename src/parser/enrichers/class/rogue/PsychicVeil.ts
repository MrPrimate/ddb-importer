import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, itemUsesTarget } from "../../data/ActivityShapes";

export default class PsychicVeil extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Spend Psionic Energy Die to Restore Use",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          activationOverride: activityActivation({
            type: "none",
          }),
          consumptionOverride: activityConsumption({
            targets: [itemUsesTarget(-1), itemUsesTarget("1", "Psionic Power")],
          }),
        },
      },
    ];
  }

  // built with the DDB "Psychic Veil" action the activity comes from; the feature pass would add a second copy
  override get effects(): IDDBEffectHint[] {
    if (!this.isAction) return [];
    return [
      {
        name: "Psychic Veil",
        statuses: ["Invisible"],
        activityMatch: "Psychic Veil",
        options: {
          durationSeconds: 3600,
          description: "Invisible for 1 hour or until dismissed; ends early immediately after you deal damage to a creature or force a creature to make a saving throw.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
    };
  }
}
