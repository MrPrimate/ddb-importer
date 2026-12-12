import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class RighteousArmament extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        action: { name: "Righteous Armament: Chains of Judgement", type: "class", rename: ["Chains of Judgement"] },
        overrides: {
          addItemConsume: true,
          itemConsumeTargetName: "Divine Blessings",
          itemConsumeValue: "1",
          data: {
            save: activitySave({
              ability: ["str"],
              dc: "8 + @abilities.wis.mod + @prof",
            }),
            damage: damagePatch({
              onSave: "none",
              parts: [
                DDBEnricherData.basicDamagePart({ customFormula: "@abilities.wis.mod", types: ["radiant"] }),
              ],
            }),
          },
        },
      },
      {
        // DDB data typo: "Retailiation"
        action: { name: "Righteous Armament: Divine Retailiation", type: "class", rename: ["Divine Retaliation"] },
        overrides: {
          addItemConsume: true,
          itemConsumeTargetName: "Divine Blessings",
          itemConsumeValue: "1",
        },
      },
      {
        action: { name: "Righteous Armament: Erupting Blades", type: "class", rename: ["Erupting Blades"] },
        overrides: {
          addItemConsume: true,
          itemConsumeTargetName: "Divine Blessings",
          itemConsumeValue: "2",
          data: {
            save: activitySave({
              ability: ["dex"],
              dc: "8 + @abilities.wis.mod + @prof",
            }),
            damage: damagePatch({
              onSave: "half",
              parts: [
                DDBEnricherData.basicDamagePart({ customFormula: `@scale.${this.classIdentifier("Rogue")}.sneak-attack`, types: ["radiant"] }),
              ],
            }),
            target: targetPatch({
              template: templatePatch({ count: "", contiguous: false, type: "line", size: "45", width: "5", height: "", units: "ft" }),
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Restrained by Chains of Judgement",
        activityMatch: "Chains of Judgement",
        statuses: ["Restrained"],
        options: {
          durationSeconds: 6,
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
