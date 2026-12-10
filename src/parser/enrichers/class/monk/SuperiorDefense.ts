import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { durationPatch } from "../../data/ActivityShapes";

export default class SuperiorDefense extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Superior Defense",
      activationType: "special",
      activationCondition: "At the start of your turn",
      targetType: "self",
      addItemConsume: true,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      itemConsumeValue: 3,
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Superior Defense",
        options: {
          durationSeconds: 60,
          description: "Resistance to all damage except Force. Ends early if you have the Incapacitated condition.",
        },
        changes: DDBEnricherData.allDamageTypes(["force"]).map((element) =>
          DDBEnricherData.ChangeHelper.damageResistanceChange(element),
        ),
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
