import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { actionActivation, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Hook Sling (Obojima: Tales from the Tall Grass): a Bonus Action hurls the barbed hook at a solid
 * surface within 20 feet, pulling you to it if it latches on, and an action (with both hands) winds
 * it back before it can be used again. The sling's one use is the hook being wound in: Hurl the
 * Hook spends it and Wind Back restores it, so dnd5e refuses a second hurl until it is wound back.
 */
export default class HookSling extends DDBEnricherData {

  static WIND = "Wind Back";

  override get activity(): IDDBActivityData {
    return {
      name: "Hurl the Hook",
      activationType: "bonus",
      activationCondition: "The hook must be wound in; a surface with no lip to grasp doesn't hold it",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: feetRange("20"),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "The surface of a solid object",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(HookSling.WIND, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-1",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }, {
        activationOverride: actionActivation("With two hands, before the hook can be hurled again"),
      }),
    ];
  }

}
