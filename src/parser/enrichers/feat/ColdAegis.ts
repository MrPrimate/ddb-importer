import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Blessing of Boreas, the "Cold Aegis" DDB action: a Reaction to Cold damage gives Cold Resistance until the end of your next turn. */
export default class ColdAegis extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You take Cold damage",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cold Aegis: Cold Resistance",
        activityMatch: "Cold Aegis",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("cold")],
        options: { expiry: "sourceEnd" },
      },
    ];
  }

}
