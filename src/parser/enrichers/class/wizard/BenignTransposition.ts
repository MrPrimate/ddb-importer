import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, rangePatch, targetPatch } from "../../data/ActivityShapes";

/**
 * Conjurer (AU 2024): a native teleport on the Transposition Distance scale (30 ft, 60 ft at
 * level 6) with Intelligence-modifier uses. The 2014 School of Conjuration feature keeps its
 * DDB defaults.
 */
export default class BenignTransposition extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2024 ? DDBEnricherData.ACTIVITY_TYPES.TELEPORT : null;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return this.is2014;
  }

  override get addAutoAdditionalActivities(): boolean {
    return this.is2014;
  }

  override get activity(): IDDBActivityData | null {
    if (this.is2014) return null;
    return {
      name: "Benign Transposition",
      activationType: "bonus",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        range: rangePatch({ override: true, value: `@scale.${this.subclassIdentifier("Conjurer")}.benign-transposition`, units: "ft", special: "" }),
        target: targetPatch({
          type: "self",
          count: "1",
          prompt: false,
          override: true,
        }),
      },
    };
  }

  /** The alternative: you and a willing Medium or smaller creature in range swap places. */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      {
        init: {
          name: "Swap Places",
          type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        },
        build: {
          generateActivation: true,
          generateConsumption: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: activityActivation({ type: "bonus" }),
        },
        overrides: {
          addItemConsume: true,
          noTemplate: true,
          data: {
            range: rangePatch({ override: true, value: `@scale.${this.subclassIdentifier("Conjurer")}.benign-transposition`, units: "ft", special: "" }),
            target: targetPatch({
              type: "creature",
              count: "2",
              special: "You and a willing Medium or smaller creature, swapping places",
              prompt: false,
              override: true,
            }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.is2014) return {};
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Benign Transposition",
        max: "max(1, @abilities.int.mod)",
        period: "lr",
      }),
    };
  }

}
