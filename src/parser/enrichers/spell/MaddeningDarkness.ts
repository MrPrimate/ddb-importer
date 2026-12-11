import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class MaddeningDarkness extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Ongoing Save",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ongoing Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activationPatch({
          type: "special",
          condition: "Starts its turn in the sphere",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({
            ability: ["wis"],
            calculation: "spellcasting",
          }),
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 8, denomination: 8, type: "psychic" }),
          ],
          onSave: "half",
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
          },
        },
      }),
    ];
  }

}
