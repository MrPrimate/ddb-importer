import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Greater Blessing of Boreas, the "Cold-Forged" DDB action: a Reaction to Fire damage gives Fire Resistance until the start of your next turn. */
export default class ColdForged extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You would take Fire damage",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cold-Forged: Fire Resistance",
        activityMatch: "Cold-Forged",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("fire")],
        options: { expiry: "sourceStart" },
      },
    ];
  }

}
