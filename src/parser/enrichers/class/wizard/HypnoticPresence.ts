import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, durationPatch, rangePatch } from "../../data/ActivityShapes";

export default class HypnoticPresence extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hypnotic Presence",
      targetType: "creature",
      activationType: "action",
      addItemConsume: true,
      data: {
        save: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
        range: rangePatch({ units: "ft", value: "10" }),
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hypnotised",
        activityMatch: "Hypnotic Presence",
        statuses: ["Charmed", "Incapacitated"],
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 20),
        ],
        options: { durationSeconds: 60 },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Hypnotic Presence",
        max: "max(1, @abilities.int.mod)",
        period: "lr",
      }),
    };
  }

}
