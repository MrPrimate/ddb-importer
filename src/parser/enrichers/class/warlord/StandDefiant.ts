import _Warlord from "./_Warlord";

/**
 * Paragon's Presence level 7. Once per Short or Long Rest (DDB's use), on being reduced to 0 Hit
 * Points the warlord regains Hit Points equal to the Charisma modifier (minimum 1), and can spend
 * Leadership Dice, one per ally within 60 feet, to regain the roll as well. Both activities spend
 * the feature's use; the one with dice is not bound by the per-turn limit.
 */
export default class StandDefiant extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.HEAL;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You are reduced to 0 Hit Points",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: _Warlord.basicDamagePart({
          customFormula: "max(1, @abilities.cha.mod)",
          types: ["healing"],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "With Leadership Dice",
          type: _Warlord.ACTIVITY_TYPES.HEAL,
          id: "healStandDefDice",
        },
        build: {
          generateConsumption: false,
          generateHealing: true,
          healingPart: _Warlord.basicDamagePart({
            customFormula: `max(1, @abilities.cha.mod) + ${_Warlord.spentDice()}`,
            types: ["healing"],
          }),
        },
        overrides: {
          activationType: "special",
          activationCondition: "You are reduced to 0 Hit Points; one Leadership Die per ally within 60 feet",
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          // the feature's own use, plus dice equal to the allies within 60 feet, which the
          // per-turn limit does not cap
          noConsumeTargets: true,
          additionalConsumptionTargets: [
            { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
            _Warlord.diceTarget({ scaling: true }),
          ],
          addConsumptionScalingMax: "",
        },
      },
    ];
  }

}
