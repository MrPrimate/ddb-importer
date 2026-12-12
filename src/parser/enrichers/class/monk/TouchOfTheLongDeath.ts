import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { activitySave, consumptionPatch, damagePatch } from "../../data/ActivityShapes";

export default class TouchOfTheLongDeath extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      addScalingMode: "amount",
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      addItemConsume: true,
      addScalingFormula: "1",
      data: {
        save: activitySave({
          ability: ["con"],
          calculation: "wis",
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "(@scaling)d10",
              type: "necrotic",
            }),
          ],
        }),
        consumption: consumptionPatch({ scaling: "10", spellSlot: true }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
    };
  }

}
