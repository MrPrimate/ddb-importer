import _Warlord from "./_Warlord";

/**
 * Paragon's Presence level 1. Initiative rolls gain the Charisma modifier (DDB's modifier, a
 * passive effect), and rolling Initiative gives the warlord Temporary Hit Points equal to the
 * Charisma modifier + proficiency bonus.
 */
export default class LeadTheCharge extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You roll Initiative",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: "@abilities.cha.mod + @prof",
          types: ["temphp"],
        }),
      },
    };
  }

}
