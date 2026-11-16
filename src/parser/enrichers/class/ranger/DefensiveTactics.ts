import DDBEnricherData from "../../data/DDBEnricherData";

export default class DefensiveTactics extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the generated id, pinned for the 2024 long rest forward
      id: "utilityDeTaclass",
      name: "Choice",
      addItemConsume: true,
      targetType: "self",
      // 2024 lets the choice change when you finish a Short or Long Rest; the 2014 choice is fixed
      activationType: this.is2014 ? "special" : "shortRest",
      activationCondition: this.is2014 ? "Chosen when you gain this feature" : "Finish a short or long rest",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      DDBEnricherData.longRestForward({
        targetId: "utilityDeTaclass",
        name: "Choice",
        condition: "Finish a long rest",
        consumeItemUse: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Escape the Horde",
        activityMatch: "Choice",
      },
      {
        name: "Multiattack Defense",
        activityMatch: "Choice",
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: {
        spent: null,
        max: "1",
        recovery: [
          { period: "sr", type: "recoverAll", formula: undefined },
        ],
      },
      retainOriginalConsumption: true,
    };
  }

}
