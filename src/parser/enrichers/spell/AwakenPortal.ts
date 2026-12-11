import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll, targetPatch } from "../data/ActivityShapes";

/**
 * DDB made the cast a Charisma save against the caster's DC, but the save is the caster's own,
 * against a DC the GM sets, when they finish a Long Rest with only one of a pair of portals awakened.
 * The cast is a plain utility on the portal, and the slot-free Long Rest Risk (a Long Rest
 * activation) rolls the 1d4 spellcasting ability reduction after a failed save; the caster rolls the
 * save from their sheet.
 */
export default class AwakenPortal extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A dormant gate, portal or Teleportation Circle",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Long Rest Risk",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "longRest",
          value: 1,
          condition: "You finish a Long Rest with only one of a pair of portals awakened: make a Charisma save against the GM's DC (in the Abomination Vaults, 10 + the portal's dungeon level). On a failure, your spellcasting ability score is reduced by 1d4 until you finish a Long Rest; failing by 5 or more instead draws the entity through.",
        }),
        target: SELF_TARGET,
        build: { noeffect: true, generateRange: true, rangeOverride: SELF_RANGE },
        overrides: {
          data: {
            sort: 2,
            roll: activityRoll({ formula: "1d4", name: "Spellcasting Ability Reduction" }),
          },
        },
      }),
    ];
  }

}
