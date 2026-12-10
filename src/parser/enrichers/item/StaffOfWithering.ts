import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Staff of Withering: on a hit, spend a charge for an extra 2d10 Necrotic and a DC 15 Constitution
 * save; on a failure the target has Disadvantage on Strength and Constitution checks and saves for
 * an hour. The official 2024 item's shape, used for both printings (the rule is the same): the
 * quarterstaff attack and a "Damage & Save" (the damage lands whatever the save). DDB's record gives
 * the save no damage, so the parser's "Save" is replaced.
 */
export default class StaffOfWithering extends DDBEnricherData {

  static DAMAGE_AND_SAVE = "Damage & Save";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  // the description parse gives the attack the withering's hour
  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: { duration: instantDuration() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(StaffOfWithering.DAMAGE_AND_SAVE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "necrotic" })],
        onSave: "full",
        condition: "When you hit with a melee attack using the staff",
        template: "creature",
        charges: "1",
        noeffect: false,
        // whoever the staff hit, at whatever reach
        range: { value: null, units: "spec" },
        data: { range: { override: true, value: null, units: "spec", special: "The creature you hit" } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Withered",
        activityMatch: StaffOfWithering.DAMAGE_AND_SAVE,
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Disadvantage on ability checks and saving throws that use Strength or Constitution.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("str"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("str"),
          DDBEnricherData.ChangeHelper.disadvantageAbilityCheckChange("con"),
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("con"),
        ],
      },
    ];
  }

}
