import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Weird: the initial save deals the big psychic hit and frightens; the end-of-turn save deals the smaller hit on a failure or ends the spell for that creature. DDB folds both rolls into one activity.
 */
export default class Weird extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: this.is2014 ? 4 : 10,
          denomination: 10,
          types: ["psychic"],
        }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "End of Turn Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: {
          type: "special",
          value: null,
          condition: "At the end of each of the frightened creature's turns",
        },
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
        }),
        build: {
          generateSave: true,
          generateDamage: true,
          generateRange: true,
          noeffect: true,
          saveOverride: activitySave({
            ability: ["wis"],
            calculation: "spellcasting",
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: this.is2014 ? 4 : 5,
              denomination: 10,
              types: ["psychic"],
            }),
          ],
          rangeOverride: rangePatch({ units: "any" }),
        },
        overrides: {
          data: {
            damage: { onSave: "none" },
          },
        },
      }),
    ];
  }

}
