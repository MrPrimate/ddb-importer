import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave, damagePatch, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Lightning Arrow: DDB folds the 4d8 to the target and the 2d8 to creatures within 10 feet into one roll; they are separate saves.
 */
export default class LightningArrow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Arrow Target",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 4,
          denomination: 8,
          types: ["lightning"],
        }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Nearby Creatures",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: specialActivation("Creatures within 10 feet of the target"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", type: "radius", size: "10", units: "ft" }),
        }),
        build: {
          generateSave: true,
          generateDamage: true,
          generateRange: true,
          noeffect: true,
          saveOverride: activitySave({
            ability: ["dex"],
            calculation: "spellcasting",
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 8,
              types: ["lightning"],
            }),
          ],
        },
        overrides: {
          data: {
            damage: damagePatch({ onSave: "half" }),
          },
        },
      }),
    ];
  }

}
