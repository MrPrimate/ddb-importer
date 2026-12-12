import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class LandsAid extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Save vs Thorn Damage",
      targetType: "creature",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@scale.lands-aid.roll",
              types: ["necrotic"],
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Healing",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateActivation: true,
          generateHealing: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
          }),
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: "@scale.lands-aid.roll",
            types: ["healing"],
          }),
          targetOverride: targetPatch({
            type: "ally",
            count: "1",
            template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: ["Healing"],
    };
  }

}
