import { DDBEnricherData } from "../../data/_module";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { activityActivation, activityConsumption, damagePatch, itemUsesTarget, targetPatch, templatePatch } from "../../data/ActivityShapes";


export default class BreathOfTheDragon extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  /**
   * @returns {DDBActivityData | null}
   */
  override get activity(): IDDBActivityData {
    return {
      name: "Breath (Cone)",
      id: "ddbBreathOfCone1",
      activationType: "special",
      targetType: "self",
      addItemConsume: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "cone", size: "30", units: "ft" }),
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Way of the Ascendant Dragon")}.breath-of-the-dragon`,
              types: ["acid", "cold", "fire", "lightning", "poison"],
            }),
          ],
        }),
      },
    };
  }

  /**
   * @returns {DDBAdditionalActivity[]}
   */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    const spend = this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus";
    return [
      {
        duplicate: true,
        id: "ddbBreathOfLine1",
        overrides: {
          name: "Breath (Line)",
          data: {
            target: targetPatch({
              template: templatePatch({ contiguous: false, type: "line", size: "30", units: "ft" }),
            }),
          },
        },
      },
      {
        init: {
          name: `Spend ${spend} to Restore Use`,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          noeffect: true,
          activationOverride: activityActivation({
            type: "none",
          }),
          consumptionOverride: activityConsumption({ targets: [itemUsesTarget(-1), itemUsesTarget("2", spend)] }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
    };
  }

}
