import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, rangePatch } from "../../data/ActivityShapes";

export default class StunningStrike extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const spend = this.is2014 ? "Ki" : "Monk's Focus";
    const activity: IDDBActivityData = {
      targetType: "creature",
      activationType: "special",
      addItemConsume: true,
      itemConsumeTargetName: spend,
      additionalConsumptionTargets: this.is2014
        ? []
        :  [
          {
            type: "itemUses",
            target: "",
            value: "1",
            scaling: {
              mode: "",
              formula: "",
            },
          },
        ],
      data: {
        range: rangePatch({ units: "touch" }),
        save: activitySave({
          ability: ["con"],
          calculation: "wis",
        }),
      },
    };

    return activity;
  }

  override get override(): IDDBOverrideData {
    return this.is2014
      ? {
        replaceActivityUses: true,
      }
      : {
        replaceActivityUses: true,
        data: {
          system: {
            uses: {
              max: 1,
              recovery: [
                { period: "turnStart", type: "recoverAll" },
              ],
              spent: 0,
            },
          },
        },
      };
  }

}
