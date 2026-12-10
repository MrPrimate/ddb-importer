import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

/** Harvest Domain Bountiful Harvest, Growing: until the end of your next turn, targets add 1d4 to attack rolls and ability checks. */
export default class GrowingBountifulHarvest extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: 6,
      targetChoice: true,
      activationType: "action",
      addItemConsume: true,
      itemConsumeTargetName: "channel-divinity-cleric",
      data: {
        range: rangePatch({ units: "ft", value: "60", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bountiful Harvest: Growing",
        options: { durationSeconds: 12, description: "Add 1d4 to attack rolls and ability checks until the end of the cleric's next turn." },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("+1d4", 20, "system.rolls.attack.mwak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("+1d4", 20, "system.rolls.attack.rwak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("+1d4", 20, "system.rolls.attack.msak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("+1d4", 20, "system.rolls.attack.rsak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("+1d4", 20, "system.rolls.ability.check.bonus"),
        ],
      },
    ];
  }

}
