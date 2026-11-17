import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Remarkable Recovery: when stabilized while dying, regain Hit Points equal to your Constitution
 * modifier (minimum 1). The extra healing on top of spells, potions and features is its own heal:
 * a `dm.amount.healing` effect would also add it to Hit Dice and to this feat's own healing.
 */
export default class RemarkableRecoveryRegainHitPoints extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      rangeSelf: true,
      activationType: "special",
      activationCondition: "You are successfully stabilized while dying",
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "max(1, @abilities.con.mod)", types: ["healing"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Bonus Healing",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateTarget: true,
          generateActivation: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "max(1, @abilities.con.mod)", types: ["healing"] }),
        },
        overrides: {
          targetType: "self",
          rangeSelf: true,
          activationType: "special",
          activationCondition: "You regain Hit Points from a spell, potion, or class feature",
        },
      },
    ];
  }

}
