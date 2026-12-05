import DDBEnricherData from "../data/DDBEnricherData";
import { itemCantripAttack, itemFeature, removeItemCasts, removeItemSpellListEntries, setItemCastDetails } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Fire Wand of the Unbroken Circle: Produce Flame costs 0 charges, or 1 charge at level 5, with the
 * wand's +5 attack bonus. A cast cantrip scales with whoever holds the wand, so the hurled flame is
 * two fixed ranged spell attacks instead: 1d8 fire for free and the level 5 2d8 for a charge. Flame
 * Blade is a cast, DDB's item spell or the one read from the description, with the same +5. A
 * Reaction and 1 charge turn a failed Concentration save on that Flame Blade into a success
 * (Unbroken Concentration). Spending the last charge calls for a d20.
 */
export default class FireWandOfTheUnbrokenCircle extends DDBEnricherData {

  static FLAME = "Produce Flame";

  static FLAME_5TH = "Produce Flame (5th Level)";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const flame = { denomination: 8, damageType: "fire", range: "60", bonus: 5 };
    return [
      itemCantripAttack(FireWandOfTheUnbrokenCircle.FLAME, { ...flame, dice: 1 }),
      itemCantripAttack(FireWandOfTheUnbrokenCircle.FLAME_5TH, { ...flame, dice: 2, charges: 1 }),
      itemFeature("Unbroken Concentration", {
        activationType: "reaction",
        charges: "1",
        condition: "When you would fail the Constitution save to keep Concentration on a Flame Blade cast from the wand, while holding it: succeed instead",
      }),
      lastChargeCheck("After spending the last charge; on a 1, the wand crumbles to ash (destroy it manually)"),
    ];
  }

  // the fixed attacks replace the Produce Flame cast
  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Flame Blade": { attack: 5 } });
    removeItemCasts(this.data, [FireWandOfTheUnbrokenCircle.FLAME]);
    removeItemSpellListEntries(this, [FireWandOfTheUnbrokenCircle.FLAME]);
  }

}
