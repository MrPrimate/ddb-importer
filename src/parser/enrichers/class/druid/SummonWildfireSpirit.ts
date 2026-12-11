import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activitySave, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class SummonWildfireSpirit extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Wildfire Spirit",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
    };
  }

  // the post-import Wild Shape link must not reach the appearance damage or the command
  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: ["Wildfire Summoning Damage", "Command Spirit"],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Wildfire Summoning Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          noeffect: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          generateDamage: true,
          generateSave: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
          }),
          saveOverride: activitySave({
            ability: ["dex"],
            calculation: "spellcasting",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" }),
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 6,
              type: "fire",
            }),
          ],
        },
      },
      {
        init: {
          name: "Command Spirit",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          noeffect: true,
          generateConsumption: false,
          generateTarget: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "bonus",
        },
      },
    ];
  }

}
