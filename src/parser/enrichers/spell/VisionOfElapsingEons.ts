import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, durationPatch, specialActivation } from "../data/ActivityShapes";

/**
 * AU 2024. The Paralyzed target repeats the Intelligence save at the end of each of its turns: a
 * failure adds an Exhaustion level (which outlasts the spell), a success ends the spell.
 */
export default class VisionOfElapsingEons extends DDBEnricherData {

  static REPEAT_SAVE_ID = "ddbVisionEons002";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return { data: { damage: damagePatch({ onSave: "none" }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        id: VisionOfElapsingEons.REPEAT_SAVE_ID,
        init: { name: "End of Turn Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateDamage: false,
          // the Exhaustion it applies must not inherit the spell's duration
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          noSpellslot: true,
          saveOverride: activitySave({ ability: ["int"], calculation: "spellcasting" }),
          activationOverride: specialActivation("End of each of the Paralyzed target's turns (a success ends the spell)"),
        },
        overrides: {
          targetType: "creature",
          removeSpellSlotConsume: true,
          noTemplate: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vision of Elapsing Eons",
        statuses: ["Paralyzed"],
        activityIdsExclude: [VisionOfElapsingEons.REPEAT_SAVE_ID],
        options: { durationSeconds: 60, description: "Repeat the save at the end of each turn; a failure adds 1 Exhaustion level." },
      },
      {
        name: "Exhaustion (Vision of Elapsing Eons)",
        activityMatch: "End of Turn Save",
        statuses: ["Exhaustion"],
        options: { description: "One Exhaustion level per failed end of turn save; it remains after the spell ends." },
      },
    ];
  }

}
