import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, activityTarget, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Acid (2024): replacing one attack of the Attack action, throw the vial at a creature or object you
 * can see within 20 feet; a Dexterity save against 8 + your Dexterity modifier and proficiency bonus
 * or 2d6 acid, nothing on a success. The srd item's shape: Throw Acid, one target, no area (the
 * parse read "within 20 feet" as a 20-foot radius on the thrower).
 */
export default class Acid extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      name: "Throw Acid",
      addItemConsume: true,
      activationCondition: "In place of one attack of the Attack action",
      noTemplate: true,
      data: {
        range: feetRange("20"),
        target: activityTarget({
          type: "creatureOrObject",
          count: "1",
          special: "You can see",
          prompt: true,
        }),
        duration: instantDuration(),
        save: activitySave({
          ability: ["dex"],
          calculation: "dex",
        }),
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

}
