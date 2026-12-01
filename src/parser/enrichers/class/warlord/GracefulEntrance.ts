import _Warlord from "./_Warlord";

/**
 * Dancer's Presence level 1. Initiative rolls gain the Charisma modifier (DDB's modifier, a passive
 * effect); rolling Initiative while not surprised, the warlord moves up to half their Speed, and
 * they and each creature they end within 5 feet of gain Temporary Hit Points equal to the Charisma
 * modifier.
 */
export default class GracefulEntrance extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You roll Initiative and aren't surprised",
      targetType: "creature",
      targetChoice: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 5,
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: "@abilities.cha.mod",
          types: ["temphp"],
        }),
      },
    };
  }

}
