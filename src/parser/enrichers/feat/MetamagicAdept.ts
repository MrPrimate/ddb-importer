import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Metamagic Adept. Each metamagic pick is built as its own document from DDB's "Metamagic - "
 * or "Metamagic:" feat action, the same document the Sorcerer gets, so of the feat's actions only
 * its own sorcery point pool becomes an activity here.
 */
export default class MetamagicAdept extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get builtFeaturesFromActionFilters(): string[] {
    return ["Sorcery Points (Metamagic Adept)"];
  }

  override get override(): IDDBOverrideData {
    return {
      retainResourceConsumption: true,
      uses: this.hasClassFeature({ featureName: "Font of Magic", className: "Sorcerer" })
        ? {
          spent: null,
          max: null,
          recovery: [],
        }
        : this._getUsesWithSpent({
          type: "feat",
          name: "Sorcery Points (Metamagic Adept)",
          max: "2",
          period: "lr",
        }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Metamagic Adept",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("2", 20, `system.scale.${this.classIdentifier("Sorcerer")}.points.value`),
        ],
      },
    ];
  }

}
