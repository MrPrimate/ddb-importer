import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Ring of Changing Shapes (The Griffon's Saddlebag: Book Two), for a sorcerer, each property once per
 * dawn from its own use (sorcery points spent by hand):
 * - Shift Spell: when a spell you cast fails to another creature's counterspell, your reaction and 3
 *   sorcery points cast a different spell of the same level or lower, with the same casting time and
 *   no consumed material components, without another slot.
 * - Spell Surge: a bonus action and 5 sorcery points cast a spell of 5th level or lower with a casting
 *   time of 1 action, even after casting a spell with your action this turn; you then can't move or
 *   take actions until after your next turn (Lethargy).
 * DDB's single dawn use and reaction utility are replaced.
 */
export default class RingOfChangingShapes extends DDBEnricherData {

  static SURGE = "Spell Surge";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Shift Spell", {
        activationType: "reaction",
        condition: "A spell you are casting fails because of another creature's counterspell: spend 3 sorcery points (by hand) to immediately cast a different spell of the same level or lower without expending another spell slot. It must have the same casting time and can't consume material components",
        period: "dawn",
      }),
      itemFeature(RingOfChangingShapes.SURGE, {
        activationType: "bonus",
        condition: "Spend 5 sorcery points (by hand) to cast a spell of 5th level or lower with a casting time of 1 action, even if you've already used your action to cast a spell this turn. Afterwards you can't move or take actions until after your next turn",
        period: "dawn",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ring of Changing Shapes: Lethargy",
        activityMatch: RingOfChangingShapes.SURGE,
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0")],
        options: { transfer: false, expiry: "sourceEnd", description: "You can't move or take actions until after your next turn." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "" }), retainActivityUseSpent: true };
  }

}
