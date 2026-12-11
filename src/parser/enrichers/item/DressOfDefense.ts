import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";
import { itemUses } from "./_ItemActivities";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dress of Defense (The Griffon's Saddlebag: Book Two): +1 AC while you wear no armor (a shield is
 * fine). Once per dawn, a bonus action and the command word raise the bonus to +3 for 1 minute.
 */
export default class DressOfDefense extends DDBEnricherData {

  static PLATES = "Protective Plates";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DressOfDefense.PLATES,
      activationType: "bonus",
      activationCondition: "Speak the command word: the armored plates emit a protective magical force",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // null before dnd5e 6.1, which knows the equipped armor only after effects apply
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    const bonus = (value: string) => {
      const change = helper.unsignedAddChange(value, 20, "system.attributes.ac.bonus");
      if (unarmored) change.conditions = helper.conditions([unarmored]);
      return change;
    };
    const gate = unarmored ? "" : " Disable it while you wear armor.";
    return [
      {
        name: "Dress of Defense",
        changes: [bonus("1")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: `+1 bonus to AC while you wear no armor; a shield is fine.${gate}` },
      },
      {
        name: "Dress of Defense: Protective Plates",
        activityMatch: DressOfDefense.PLATES,
        changes: [bonus("2")],
        options: { transfer: false, durationSeconds: 60, description: `The dress's AC bonus increases to +3 while you wear no armor.${gate}` },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
