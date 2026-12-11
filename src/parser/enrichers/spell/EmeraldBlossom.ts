import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast conjures the bulb in a space within range (DDB made it a 20-point heal, the bulb's total).
 * At the end of each of the caster's turns, allies of their choice in its 10-foot emanation regain
 * 5 Hit Points each, the slot-free Blossom Healing; the bulb vanishes after restoring 20 in all, 5
 * more per slot level above 3rd, tracked by hand. The radius is stationary so it stays on the bulb
 * instead of attaching to a token it is placed over.
 */
export default class EmeraldBlossom extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "An unoccupied space",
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
        name: "Blossom Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the end of each of your turns; the bulb vanishes after restoring 20 Hit Points in all, 5 more per slot level above 3rd",
        }),
        target: targetPatch({
          type: "ally",
          choice: true,
          special: "Allies of your choice in the bulb's 10-foot emanation",
          template: templatePatch({ stationary: true, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "5", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
