import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class DreadLord extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Dread Lord",
      targetType: "creature",
      data: {
        duration: durationPatch({ units: "minute", value: "1", override: true }),
        target: targetPatch({
          type: "enemy",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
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
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "psychic" }),
          ],
          activationOverride: specialActivation("Enemy frightened of the paladin starts its turn in the aura (skip unfrightened enemies)"),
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
