import _Warlord from "./_Warlord";

/**
 * Dancer's Presence level 3. A Bonus Action and one Leadership Die distract a creature within 30
 * feet: until the start of the warlord's next turn, if it attacks someone other than the warlord
 * while the warlord is within its reach, the Leadership Die is subtracted from that attack roll.
 */
export default class BewilderingStepsDistract extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 30,
      ..._Warlord.spendDice(),
      data: {
        roll: {
          prompt: false,
          visible: true,
          name: "Attack Roll Penalty",
          formula: _Warlord.DIE,
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Distracted",
        activityMatch: this.data.name,
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Attacks against creatures other than the warlord, while the warlord is within reach, subtract the warlord's Leadership Die.",
        },
      },
    ];
  }

}
