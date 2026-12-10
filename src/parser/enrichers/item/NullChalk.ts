import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Null Chalk (The Griffon's Saddlebag: Book One): a pouch of 1d4 + 1 sticks (uses at the maximum, 5),
 * each drawing a 50-foot line as a Magic action that lasts 8 hours and blocks magic (Draw the Line).
 * The first time each turn a Celestial, Elemental, Fey, Fiend or Undead tries to cross, it makes a DC 16
 * Charisma save: on a failure it takes 2d8 Force damage, is pushed back up to 10 feet and its Speed is 0
 * until the start of its next turn; on a success half damage and it passes (Cross the Line).
 */
export default class NullChalk extends DDBEnricherData {

  static CROSS = "Cross the Line";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Draw the Line",
      activationType: "action",
      activationCondition: "Touch a stick to the ground, wall or ceiling: a continuous line up to 50 feet long and 1 foot thick, its effect reaching 20 feet from the surface. Magic can't cross it, targets have Total Cover against magic from the other side, and magic items crossing it are mundane for 1 round. The stick crumbles to powder. A one-foot break or 1 minute of smudging ends it; dispel magic treats it as a level 6 spell",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "space",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "hour", value: "8" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(NullChalk.CROSS, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "The first time on a turn a Celestial, Elemental, Fey, Fiend or Undead tries to cross the line. On a failure it is also pushed up to 10 feet away from the line; apply Repelled only on a failure",
        save: { ability: ["cha"], formula: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "force" })],
        onSave: "half",
        range: { value: null, units: "spec", special: "A creature crossing the line" },
        data: { duration: activityDuration({ units: "round", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Null Chalk: Repelled",
      activityMatch: NullChalk.CROSS,
      changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange(0)],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "targetStart",
        description: "Failed to cross the line: Speed 0 until the start of your next turn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5");
  }

}
