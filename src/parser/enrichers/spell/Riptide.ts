import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * DDB built the cast as an attack. It is a utility on one creature in at least 2 feet of water,
 * applying the current marker. The Strength save at the start of each of the target's turns is the
 * slot-free Turn Start Save: a failure drags it 30 feet in the chosen direction and drops its swim
 * speed to 0 until the start of its next turn. Changing the direction (a bonus action) and the spell
 * ending out of range or water are left to the table.
 */
export default class Riptide extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see in at least 2 feet of water",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of the target's turns; a failure drags it 30 feet in the chosen direction",
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Riptide: Current",
        activityMatch: "Cast",
        options: {
          // the spell's own duration, not the turn edge in the spell text
          expiry: null,
          description: "Turbulent currents wrap around you. Make a Strength saving throw at the start of each of your turns: on a failure you are dragged 30 feet in the caster's chosen direction and your swimming speed is 0 until the start of your next turn.",
        },
      },
      {
        name: "Riptide: Dragged",
        activityMatch: "Turn Start Save",
        options: {
          expiry: "targetStart",
          description: "Dragged by the current: your swimming speed is 0 until the start of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("0", 50, "system.attributes.movement.speeds.swim"),
        ],
      },
    ];
  }

}
