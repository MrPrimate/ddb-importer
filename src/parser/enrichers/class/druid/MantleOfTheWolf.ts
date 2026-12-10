import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../../data/ActivityShapes";

export default class MantleOfTheWolf extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    if (this.isAction) return null;
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    if (this.isAction) return null;
    return {
      name: "Manifest Mantle",
      targetType: "self",
      activationType: "action",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
      data: {
        range: rangePatch({ units: "self" }),
        duration: durationPatch({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Mantle of the Wolf",
        activityMatch: "Manifest Mantle",
        options: {
          durationSeconds: 600,
          description: "You add your Wisdom modifier to Strength (Athletics) checks and Strength saving throws, and can replace one melee attack with a spectral bite attack.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("max(1, @abilities.wis.mod)", 20, "system.abilities.str.save.roll.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("max(1, @abilities.wis.mod)", 20, "system.skills.ath.roll.bonus"),
        ],
      },
    ];
  }

}
