import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, activityUsesTarget, itemUsesTarget, spellSlotTarget, targetPatch } from "../../data/ActivityShapes";

export default class WildResurgence extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spend Spell Slot for Wild Shape Use",
      addItemConsume: true,
      itemConsumeValue: "-1",
      activationType: "special",
      activationCondition: "Once on each of your turns",
      data: {
        img: "systems/dnd5e/icons/svg/abilities/intelligence.svg",
      },
      // a spell slot of any level
      addConsumptionScalingMax: "9",
      additionalConsumptionTargets: [
        spellSlotTarget("1", "1", { scalingMode: "level" }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const uses = this._getUsesWithSpent({
      type: "class",
      name: "Wild Resurgence: Regain Spell Slot",
      max: "1",
      period: "lr",
      override: true,
    });
    return [
      {
        init: {
          name: "Spend Wild Shape to Regain Spell Slot",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          img: "systems/dnd5e/icons/svg/trait.svg",
          generateConsumption: true,
          generateTarget: true,
          generateUses: true,
          // always a level 1 slot: no scaling
          consumptionOverride: activityConsumption({
            targets: [itemUsesTarget(1), activityUsesTarget(1), spellSlotTarget("1", "-1")],
          }),
          targetOverride: targetPatch({
            type: "self",
            count: "1",
          }),
          usesOverride: uses,
        },
      },
    ];
  }

}
