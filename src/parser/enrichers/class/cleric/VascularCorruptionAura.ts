import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class VascularCorruptionAura extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate Aura",
      activationType: "action",
      targetType: "creature",
      addItemConsume: true,
      data: {
        duration: durationPatch({ units: "minute", value: "1", override: true }),
        target: targetPatch({
          type: "enemy",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnStart"],
            enterOn: "movement",
            activityName: "Aura Damage",
            excludeSelf: true,
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Aura Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "necrotic" }),
          ],
          activationOverride: specialActivation("Hostile creature with blood enters the aura or starts its turn there (skip bloodless creatures)"),
          targetOverride: targetPatch({
            type: "enemy",
            count: "1",
            override: true,
          }),
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
          },
        },
      },
    ];
  }

}
