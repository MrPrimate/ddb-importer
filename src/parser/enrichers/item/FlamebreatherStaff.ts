import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Flamebreather Staff (The Griffon's Saddlebag: Book Two): an extra 1d4 fire on a hit (DDB's). Once per
 * dawn, while holding it, an action and the command word release a gout of flame as burning hands
 * (DC 13), spending the item's use. DDB ships no item spell, so the cast is built here; a spell missing
 * from the compendium leaves a "Cast Burning Hands" utility in its place.
 */
export default class FlamebreatherStaff extends WeaponProperties {

  static SPELL = "Burning Hands";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: FlamebreatherStaff.SPELL, charges: 1, dc: 13, condition: "While holding the staff, speak its command word" }]),
      ...(shippedItemSpellNames(this).includes(FlamebreatherStaff.SPELL) ? [] : [itemCast(FlamebreatherStaff.SPELL, { charges: 1, dc: 13 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: FlamebreatherStaff.SPELL, charges: 1 }]);
    dropCastFallbacks(this, [FlamebreatherStaff.SPELL]);
    setItemCastDetails(this.data, {
      [FlamebreatherStaff.SPELL]: {
        dc: 13,
        activation: { type: "action", value: 1, condition: "While holding the staff, speak its command word: a gout of flame from its end" },
      },
    });
  }

}
