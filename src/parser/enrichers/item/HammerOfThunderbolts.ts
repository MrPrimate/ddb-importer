import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class HammerOfThunderbolts extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      name: "Attack",
      noeffect: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Giant: Save vs Death",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateTarget: true,
          targetOverride: targetPatch({
            type: "creature",
          }),
          saveOverride: activitySave({
            ability: ["con"],
            dc: "17",
          }),
        },
      },
      {
        init: {
          name: "Ranged Attack (Uses Charge)",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateDamage: true,
          generateAttack: true,
          generateConsumption: true,
          attackOverride: {
            ability: "str",
            type: {
              value: "ranged",
              classification: "weapon",
            },
          },
          rangeOverride: {
            override: true,
            value: "20",
            // long: "60",
            units: "ft",
          },
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
          }),
        },
      },
      {
        init: {
          name: "Save vs Stunned",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateTarget: true,
          targetOverride: targetPatch({
            type: "creature",
            template: templatePatch({ type: "radius", size: "30", units: "ft" }),
          }),
          saveOverride: activitySave({
            ability: ["con"],
            dc: "17",
          }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.range.long": "60",
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        options: {
          transfer: false,
        },
        activityMatch: "Giant: Save vs Death",
      },
      {
        options: {
          transfer: false,
        },
        statuses: ["Stunned"],
        activityMatch: "Save vs Stunned",
      },
    ];
  }

}
