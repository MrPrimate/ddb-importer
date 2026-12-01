import _Warlord from "./_Warlord";

/**
 * Commander's Presence level 3. Helpful Word costs no Leadership Die when the warlord is within 5
 * feet of the creature the Help action targets; Leadership Dice can be spent to apply Rallying Mark
 * to that creature as part of the same Help (its own activity, so it takes no second Bonus Action).
 */
export default class KeenPointer extends _Warlord {

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Rallying Mark",
          type: _Warlord.ACTIVITY_TYPES.DAMAGE,
          id: "damageKeenPtMark",
        },
        build: {
          generateConsumption: false,
          generateDamage: true,
          damageParts: [
            _Warlord.basicDamagePart({
              customFormula: _Warlord.spentDice(),
              types: _Warlord.allDamageTypes(),
            }),
          ],
        },
        overrides: {
          activationType: "special",
          activationCondition: "As part of Keen Pointer's Help action, against the creature it targets",
          targetType: "enemy",
          targetCount: 1,
          noTemplate: true,
          rangeType: "ft",
          rangeValue: 5,
          ..._Warlord.spendDice({ scaling: true }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Rallying Mark",
        activityMatch: "Rallying Mark",
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "The next ally to roll damage against this creature before the start of the warlord's next turn adds the Leadership Dice to the damage and regains Hit Points equal to the dice rolled.",
        },
      },
    ];
  }

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "You are within 5 feet of the creature you take the Help action against",
      targetType: "ally",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 30,
      noConsumeTargets: true,
    };
  }

}
