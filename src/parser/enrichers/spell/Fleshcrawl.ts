import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * Cast is the Constitution save for 8d10 Necrotic, half on a success. On a failure the target's
 * flayed skin rises as the Fleshling Construct, which the companion parser builds from the stat
 * block in the text: Animate Flayed Skin summons it without a slot and joins the cast's
 * concentration rather than starting another (ConcentrationFollowUp).
 */
export default class Fleshcrawl extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Animate Flayed Skin",
      noSpellslot: true,
      noConsumeTargets: true,
      data: {
        sort: 2,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "When the target fails its saving throw",
        }),
        flags: { ddbimporter: { joinConcentration: true } },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Cast", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 10, type: "necrotic", scalingMode: "none", scalingNumber: null })],
          generateTarget: true,
          targetOverride: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
        },
        overrides: { data: { sort: 1 } },
      },
    ];
  }

}
