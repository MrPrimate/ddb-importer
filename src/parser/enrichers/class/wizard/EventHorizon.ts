import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class EventHorizon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate",
      targetType: "enemy",
      activationType: "action",
      activationCondition: "Lasts 1 minute (concentration)",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Ongoing Save",
            excludeSelf: true,
          }),
        ],
        range: rangePatch({ units: "self" }),
        target: targetPatch({
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Ongoing Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateSave: true,
          generateDamage: true,
          onSave: "half",
          saveOverride: activitySave({
            ability: ["str"],
            calculation: "spellcasting",
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "force" }),
          ],
          activationOverride: specialActivation("Hostile creature starts its turn in the sphere"),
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

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Event Horizon: Held",
        activityMatch: "Ongoing Save",
        options: {
          expiry: "targetStart",
          description: "Speed 0 until the start of its next turn (on a success, every foot of movement costs 2 extra feet this turn).",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 50),
        ],
      },
    ];
  }

}
