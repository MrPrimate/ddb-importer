import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class AuraOfResilience extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.isAction ? null : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    if (this.isAction) return {};
    return {
      name: "Aura of Resilience",
      targetType: "self",
      activationType: "special",
      activationCondition: "When you use your Dig Deep",
      addItemConsume: true,
      data: {
        duration: durationPatch({ units: "minute", value: "10", special: "" }),
        target: {
          override: true,
          template: {
            type: "radius",
            size: "10",
            units: "ft",
          },
          affects: {
            type: "ally",
          },
        },
        behaviors: [
          DDBEnricherData.BehaviorHelper.applyEffect({
            effects: [
              DDBEnricherData.SRDEffects.damageResistance("bludgeoning"),
              DDBEnricherData.SRDEffects.damageResistance("piercing"),
              DDBEnricherData.SRDEffects.damageResistance("slashing"),
            ],
          }),
        ],
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Aura of Resilience",
        includesName: true,
        max: "1",
        period: "lr",
      }),
    };
  }

}
