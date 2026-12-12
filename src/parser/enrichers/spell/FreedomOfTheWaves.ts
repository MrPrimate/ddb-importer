import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB's area data gives the cylinder a 10 ft radius; the text's is 15 ft (10 ft tall), set on the
 * spell so the save inherits it. A creature takes the damage and falls Prone only on a failed save,
 * so a success takes nothing.
 * The caster's optional teleport to a space within the area is a slot-free part of the casting;
 * the creatures that automatically succeed stay text.
 */
export default class FreedomOfTheWaves extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.target.template": {
          size: "15",
          height: "10",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Vanish into the Deluge",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "As part of casting the spell, if you are within its area",
        }),
        target: targetPatch({
          type: "self",
          count: "1",
          template: templatePatch(),
          prompt: false,
        }),
        build: {
          generateAttack: false,
          generateDamage: false,
          generateRange: true,
          generateSave: false,
          // the far edge of the 15-foot-radius area is at most 30 feet away
          rangeOverride: rangePatch({ units: "ft", value: "30", special: "An unoccupied space you can see within the spell's area" }),
        },
        overrides: {
          noeffect: true,
        },
      }),
    ];
  }

}
