import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ArmsOfTheAstralSelfSummon extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      rangeSelf: true,
      data: {
        target: targetPatch({
          type: "enemy",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
        }),
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `2@scale.${this.classIdentifier("Monk")}.die.die`,
              type: "force",
            }),
          ],
          onSave: "none",
        },
      },
    };
  }

}
