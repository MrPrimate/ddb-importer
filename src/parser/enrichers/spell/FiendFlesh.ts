import DDBEnricherData from "../data/DDBEnricherData";

/** The touched willing creature has Resistance to Cold, Fire and Lightning damage and Immunity to Poison damage. */
export default class FiendFlesh extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: { override: true, affects: { count: "1", type: "willing", choice: false, special: "" }, template: {} },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fiend Flesh",
        options: {
          description: "Your skin is red scales: you have Resistance to Cold, Fire and Lightning damage and Immunity to Poison damage.",
        },
        changes: [
          ...["cold", "fire", "lightning"].map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
          DDBEnricherData.ChangeHelper.damageImmunityChange("poison"),
        ],
      },
    ];
  }

}
