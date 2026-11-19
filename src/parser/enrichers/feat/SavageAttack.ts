import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Savagery, the "Savage Attack" DDB action: on your first melee weapon attack of a turn, add your Proficiency Bonus to melee weapon damage and take -2 AC until your next turn. */
export default class SavageAttack extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You make your first melee weapon attack roll on your turn",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Savage Attack",
        activityMatch: "Savage Attack",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("+@prof", 20, "system.rolls.damage.mwak.bonus"),
          DDBEnricherData.ChangeHelper.addChange("-2", 20, "system.attributes.ac.bonus"),
        ],
        options: { expiry: "sourceStart", description: "Melee weapon damage rolls add your Proficiency Bonus; -2 AC until the start of your next turn." },
      },
    ];
  }

}
