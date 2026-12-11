import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, activityTarget, activityTemplate, rangePatch, savePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB rolls the 4d8 save as the cast, with an Exhaustion effect that ends after a minute. The cast
 * fills a 120-foot-radius sphere around the caster with darkness; each creature the caster chooses
 * that ends its turn there saves (Turn Save, slot-free), taking half on a success. A failure also
 * gives one Exhaustion level, which outlasts the spell and so is added by hand.
 */
export default class DyingOfTheLight extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        save: savePatch({ ability: [] }),
        range: rangePatch({ units: "self", override: true }),
        target: activityTarget({
          type: "",
          template: activityTemplate({ type: "sphere", size: "120" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature you choose ends its turn in the darkness; a failure also gives one level of Exhaustion",
        }),
        target: targetPatch({ type: "creature", count: "", choice: false, special: "", template: templatePatch(), override: true }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
