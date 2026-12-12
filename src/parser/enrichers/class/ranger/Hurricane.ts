import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Rocborne: a Reaction to damage gives you resistance to it, and creatures of your choice within 15
 * feet make a Strength save against your spell save DC or take Bludgeoning damage equal to your Ranger
 * level and fall Prone; half damage and no Prone on a success.
 */
export default class Hurricane extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "You take damage",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "self", override: true }),
        target: targetPatch({
          type: "creature",
          choice: true,
          template: templatePatch({ contiguous: false, type: "radius", size: "15", units: "ft" }),
          override: true,
        }),
        save: activitySave({
          ability: ["str"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ customFormula: `@classes.${this.classIdentifier("Ranger")}.levels`, types: ["bludgeoning"] })],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{ name: "Hurricane: Prone", statuses: ["Prone"] }];
  }

}
