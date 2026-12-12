import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * College of Whistles Ride the Rails: a 120-foot by 10-foot line from you. Creatures in it make a
 * Wisdom save against your spell save DC or are Deafened until the start of your next turn, pushed
 * 10 feet and take Psychic damage of three Bardic Inspiration dice; you and up to six willing
 * creatures teleport along the line.
 */
export default class SummonSpectralLocomotive extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "self", override: true }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "line", size: "120", width: "10", units: "ft" }),
          override: true,
        }),
        save: activitySave({
          ability: ["wis"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({ customFormula: `3d@scale.${this.classIdentifier("Bard")}.inspiration.faces`, types: ["psychic"] }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ride the Rails: Deafened",
        statuses: ["Deafened"],
        options: { durationSeconds: 6, description: "Deafened until the start of the bard's next turn, and pushed up to 10 feet away from the line's origin." },
      },
    ];
  }

}
