import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Blessing of Jormungandr, the "Poison Resilience" DDB action: a Reaction to Poison damage gives Poison Resistance until the end of your next turn. */
export default class PoisonResilience extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You take Poison damage",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Poison Resilience: Poison Resistance",
        activityMatch: "Poison Resilience",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("poison")],
        options: { expiry: "sourceEnd" },
      },
    ];
  }

}
