import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Blessing of Baldur, the "Radiant Aura" DDB action: Bright Light in a 10-foot radius and Dim Light for 10 more until you end it with another Bonus Action. */
export default class RadiantAura extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "self",
      rangeSelf: true,
      // the parser reads the light's radius as an area to place
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Radiant Aura",
        activityMatch: "Radiant Aura",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.dim"),
        ],
        options: { durationSeconds: null, description: "Bright golden light in a 10-foot radius and Dim Light for another 10 feet." },
      },
    ];
  }

}
