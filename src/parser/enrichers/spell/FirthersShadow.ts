import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activityRoll, activitySave } from "../data/ActivityShapes";

/**
 * Cast is the Intelligence save for 4d10 psychic (+1d10 per slot level above 3rd), half on a
 * success. DDB also rolled the later 4d6 with it: that is the slot-free Ongoing Save, the action on
 * each later turn against a creature that failed the first save (4d6, +1d6 per slot level, half on
 * a success, which also ends the spell). Each failure teaches the caster something from the
 * spell's d6 table, rolled with Thing Learnt.
 */
export default class FirthersShadow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "psychic", scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ongoing Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: actionActivation("A creature that failed the first save; a success ends the spell"),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["int"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "psychic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Thing Learnt",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature fails a save against the spell",
        }),
        target: null,
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d6", name: "Thing Learnt (d6 table)" }),
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

}
