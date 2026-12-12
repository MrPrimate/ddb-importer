import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch } from "../../data/ActivityShapes";

/**
 * A Magic action: a 20-foot sphere within 120 feet, Dexterity save against the monk's DC,
 * three Martial Arts dice of the chosen type and half on a success. The sphere's template is
 * read from the text; the range and save are not.
 */
export default class ElementalBurst extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "ft", value: "120" }),
        save: activitySave({
          ability: ["dex"],
          calculation: "wis",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Warrior of the Elements")}.elemental-burst`,
              types: ["acid", "cold", "fire", "lightning", "thunder"],
            }),
          ],
        }),
      },
    };
  }
}
