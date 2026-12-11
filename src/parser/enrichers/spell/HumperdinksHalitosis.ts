import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * Cast is the cone's Constitution save for 3d4 acid, half on a success (DDB rolled the lingering
 * damage with it). The fumes linger until the end of the caster's next turn: a creature ending its
 * turn in them makes the slot-free Lingering Fumes save for the same damage. Both grow 1d4 per slot
 * level above 1st.
 */
export default class HumperdinksHalitosis extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 4, type: "acid", scalingMode: "whole", scalingNumber: 1 }),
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
        name: "Lingering Fumes",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature ends its turn in the fumes, until the end of your next turn",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 4, type: "acid", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
