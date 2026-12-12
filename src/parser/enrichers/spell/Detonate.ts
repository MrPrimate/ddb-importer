import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class Detonate extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Seed (Constitution Save)",
      targetType: "creature",
      noTemplate: true,
      data: {
        save: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 10, denomination: 10, type: "fire", scalingMode: "none" })],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Explosion (Dexterity Save)",
          noSpellslot: true,
          removeSpellSlotConsume: true,
          activationType: "special",
          activationCondition: "Immediately after the seed's save; excludes the target",
          data: {
            save: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
            range: rangePatch({ units: "spec", value: null, override: true }),
            target: targetPatch({
              type: "creature",
              template: templatePatch({ type: "radius", size: "60", units: "ft" }),
              override: true,
            }),
          },
        },
      },
    ];
  }

}
