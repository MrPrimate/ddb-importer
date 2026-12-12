import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class CrushingGuilt extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      targetType: "creature",
      addItemConsume: true,
      itemConsumeValue: "3",
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      data: {
        target: targetPatch({
          type: "creature",
          choice: true,
          template: templatePatch({ contiguous: false, type: "radius", size: "20", units: "ft" }),
        }),
        save: activitySave({
          ability: ["wis"],
          calculation: "wis",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `3@scale.${this.classIdentifier("Monk")}.die.die`,
              type: "psychic",
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        statuses: ["Prone"],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }

}
