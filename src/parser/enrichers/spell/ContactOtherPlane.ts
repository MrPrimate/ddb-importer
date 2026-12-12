import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Contact Other Plane: the DC 15 Intelligence save against the entity, with 6d6 psychic damage and,
 * until a long rest, insanity (2014) or the Incapacitated condition (2024) on a failure. Nothing
 * happens on a success.
 */
export default class ContactOtherPlane extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Contact Entity",
      targetType: "self",
      data: {
        save: {
          ability: ["int"],
          // dnd5e reads the formula only when the calculation is empty
          dc: { calculation: "", formula: "15" },
        },
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 6,
              denomination: 6,
              types: ["psychic"],
              // the damage does not grow with a higher slot
              scalingMode: "none",
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      this.is2014
        ? {
          // no Incapacitated status: under 2024 rules it would add Initiative Disadvantage
          name: "Contact Other Plane: Insanity",
          options: {
            durationSeconds: null,
            expiry: "longRest",
            description: "On a failed save only. Insane until you finish a Long Rest: you can't take actions, can't understand what other creatures say, can't read, and speak only in gibberish. Greater Restoration ends this effect.",
          },
        }
        : {
          name: "Contact Other Plane: Incapacitated",
          statuses: ["Incapacitated"],
          options: {
            durationSeconds: null,
            expiry: "longRest",
            description: "On a failed save only. Incapacitated until you finish a Long Rest. Greater Restoration ends this effect.",
          },
        },
    ];
  }

}
