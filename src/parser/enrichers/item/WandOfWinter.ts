import DDBEnricherData from "../data/DDBEnricherData";
import { itemCantripAttack, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Winter: 7 charges (1d6 + 1 back at dawn) casting Ray of Frost (free, or 1 charge at 5th
 * level; +5 to hit), Sleet Storm (3 charges, DC 15) or Ice Storm (4 charges, DC 15); spending the
 * last charge calls for a d20, and a 20 destroys the wand. A cast cantrip scales with whoever holds
 * the wand, so Ray of Frost is two fixed ranged spell attacks instead: 1d8 cold for free and the
 * 5th-level 2d8 for a charge, each slowing the target by 10 feet until the start of your next turn.
 * Sleet Storm and Ice Storm are casts: DDB's item spells or the ones read from the description.
 */
export default class WandOfWinter extends DDBEnricherData {

  static RAY = "Ray of Frost";

  static RAY_5TH = "Ray of Frost (5th Level)";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const ray = { denomination: 8, damageType: "cold", range: "60", bonus: 5 };
    return [
      itemCantripAttack(WandOfWinter.RAY, { ...ray, dice: 1 }),
      itemCantripAttack(WandOfWinter.RAY_5TH, { ...ray, dice: 2, charges: 1 }),
      lastChargeCheck("After spending the last charge; on a 20, the wand melts away (destroy it manually)"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ray of Frost",
      activitiesMatch: [WandOfWinter.RAY, WandOfWinter.RAY_5TH],
      options: { transfer: false, expiry: "sourceStart", description: "Speed reduced by 10 feet until the start of the wand user's next turn." },
      changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-10", 20)],
    }];
  }

  // the fixed attacks replace the Ray of Frost cast, DDB's item spell or the one read from the
  // description
  override async cleanup(): Promise<void> {
    removeItemCasts(this.data, [WandOfWinter.RAY]);
    removeItemSpellListEntries(this, [WandOfWinter.RAY]);
  }

}
