import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks,
  dropCastFallbacks,
  itemCast,
  itemCastSpellName,
  itemUses,
  setItemCastCharges,
  setItemCastDetails,
  setItemCastUses,
  shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * Spell Duelist's Trophy (Arcana Unleashed): Mage Hand at will, and Dispel Magic once per dawn as
 * part of a melee spell attack that hits, targeting the creature hit. The official item's shape: one
 * item use back at dawn, which the Dispel Magic cast spends, and no parsed utility. DDB's munched
 * record ships both casts once per dawn on their own uses; its character record carries the item use,
 * spent by the cast and by a parsed utility as well. Casts are built when DDB ships none, with
 * "Cast <Spell>" utilities when a spell is missing from the compendium. Helping Hand is text.
 */
export default class SpellDuelistsTrophy extends DDBEnricherData {

  static DISPEL = "Dispel Magic";

  static HAND = "Mage Hand";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks([
        { spell: SpellDuelistsTrophy.HAND },
        { spell: SpellDuelistsTrophy.DISPEL, charges: 1, activationType: "special", targetCreature: true, condition: "When you hit a creature with a melee spell attack, targeting that creature" },
      ]),
      ...(shipped.includes(SpellDuelistsTrophy.HAND) ? [] : [itemCast(SpellDuelistsTrophy.HAND)]),
      ...(shipped.includes(SpellDuelistsTrophy.DISPEL) ? [] : [itemCast(SpellDuelistsTrophy.DISPEL, { charges: 1 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { uses?: Partial<I5eSystemLimitedUses>; activities?: Record<string, I5eActivity> } };
    // a munched record spends Dispel Magic's own use, which becomes the item's
    const dispel = Object.values(data.system?.activities ?? {})
      .find((activity) => activity.type === "cast" && itemCastSpellName(activity) === SpellDuelistsTrophy.DISPEL);
    const castSpent = Number(dispel?.uses?.spent ?? 0);
    if (data.system?.uses && castSpent > Number(data.system.uses.spent ?? 0)) data.system.uses.spent = Math.min(castSpent, 1);
    dropCastFallbacks(this, [SpellDuelistsTrophy.HAND, SpellDuelistsTrophy.DISPEL]);
    setItemCastUses(data, { unlimited: [SpellDuelistsTrophy.HAND] });
    setItemCastCharges(data, [{ spell: SpellDuelistsTrophy.DISPEL, charges: 1 }]);
    setItemCastDetails(data, {
      [SpellDuelistsTrophy.DISPEL]: {
        activation: { type: "special", value: null, condition: "When you hit a creature with a melee spell attack, as part of that attack" },
        range: { value: "", units: "spec", special: "The creature hit by the triggering melee spell attack" },
        target: {
          affects: { count: "1", type: "creature", choice: false, special: "The creature you hit" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
