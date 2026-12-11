import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, rangePatch } from "../data/ActivityShapes";

/**
 * DDB rolls the indoor 1d12 and the outdoor 2d12 together. The cast is the indoor door's save
 * (1d12 lightning) for creatures within 5 feet of either space; the teleport (120 feet), the
 * outdoor teleport (240 feet), each later turn's bonus action door, and the outdoor storm's 2d12
 * save are slot-free activities. From a 5th-level slot one creature within 5 feet can come along, unharmed.
 */
export default class StormDoor extends DDBEnricherData {

  static lightning(number: number): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number, denomination: 12, type: "lightning", scalingMode: "none", scalingNumber: null });
  }

  static AREA: I5eActivityTarget = {
    override: true,
    affects: { count: "", type: "creature", choice: false, special: "Within 5 feet of the space you left and of your new space" },
    template: {},
  };

  static doorSave(name: string, activation: I5eActivityActivation, dice: number): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      activation,
      target: StormDoor.AREA,
      build: {
        noeffect: true,
        generateSave: true,
        generateDamage: true,
        saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        onSave: "half",
        damageParts: [StormDoor.lightning(dice)],
      },
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { target: { ...StormDoor.AREA, prompt: false } },
      removeDamageParts: true,
      damageParts: [StormDoor.lightning(1)],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Teleport",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "With each storm door: to an unoccupied space you can see",
        }),
        target: { ...SELF_TARGET, affects: { count: "1", type: "self" } },
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "120", special: "" }),
        },
      }),
      slotFreeActivity({
        name: "Outdoor Teleport",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "With each storm door outdoors, once the storm develops within 1 minute",
        }),
        target: { ...SELF_TARGET, affects: { count: "1", type: "self" } },
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "240", special: "" }),
        },
      }),
      StormDoor.doorSave("New Storm Door", { type: "bonus", value: 1, condition: "On each of your later turns, to a different space" }, 1),
      StormDoor.doorSave("Outdoor Storm Door", { type: "special", value: 1, condition: "Outdoors, once the storm develops within 1 minute: a door's damage becomes 2d12" }, 2),
    ];
  }

}
