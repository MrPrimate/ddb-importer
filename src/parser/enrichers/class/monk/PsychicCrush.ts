import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { activitySave, damagePatch } from "../../data/ActivityShapes";

export default class PsychicCrush extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "creature",
      addItemConsume: true,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      data: {
        save: activitySave({
          ability: ["str"],
          calculation: "wis",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 8,
              type: "force",
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: "<p><em>The creature takes 1d8 Force damage per Pressure Point it has; adjust the damage roll to match.</em></p>",
    };
  }

}
