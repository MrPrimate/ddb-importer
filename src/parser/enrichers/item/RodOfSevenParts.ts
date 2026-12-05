import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks,
  dropCastFallbacks,
  dropOwnUseCastFallbacks,
  finishOwnUseCasts,
  itemCast,
  itemUses,
  ownUseCastFallbacks,
  ownUseCasts,
  setItemCastCharges,
  setItemCastDetails,
  setItemCastUses,
  shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * Rod of Seven Parts (Vecna: Eve of Ruin), the whole rod and each "(First Piece)" record. A piece casts
 * its spell as an action once per dawn (its own use; a Cast utility on its own use stands in when the
 * spell is not in the compendium): commune, arcane gate, reverse gravity (DC 18), regenerate, find the
 * path, mirage arcane, simulacrum. The assembled rod is a +3 quarterstaff (DDB's) with 7 charges, 1d4 + 3
 * at dawn (DDB's, kept spent across a re-import): 1 charge casts any of the seven as an action, and
 * detect evil and good is free; a Cast utility per spell, on the same cost, stands in when the spell
 * is not in the compendium.
 */
export default class RodOfSevenParts extends DDBEnricherData {

  // the description lists every piece's spell; each piece casts only its own
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static PIECES: Record<string, string> = {
    First: "Commune",
    Second: "Arcane Gate",
    Third: "Reverse Gravity",
    Fourth: "Regenerate",
    Fifth: "Find the Path",
    Sixth: "Mirage Arcane",
    Seventh: "Simulacrum",
  };

  static DC: Record<string, number> = { "Reverse Gravity": 18 };

  get piece(): string | undefined {
    const name = this.ddbParser?.originalName ?? this.name;
    return (/\((\w+) Piece\)\s*$/).exec(name)?.[1];
  }

  get pieceCasts(): Parameters<typeof ownUseCasts>[1] {
    const spell = this.piece ? RodOfSevenParts.PIECES[this.piece] : undefined;
    if (!spell) return [];
    return [{
      spell,
      ...(RodOfSevenParts.DC[spell] ? { dc: RodOfSevenParts.DC[spell] } : {}),
      activation: { type: "action", value: 1, condition: "While holding this piece of the broken rod" },
    }];
  }

  get rodSpells(): string[] {
    return Object.values(RodOfSevenParts.PIECES);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.piece) return [...ownUseCastFallbacks(this.pieceCasts), ...ownUseCasts(this, this.pieceCasts)];
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks([
        ...this.rodSpells.map((spell) => ({ spell, charges: 1, dc: RodOfSevenParts.DC[spell], condition: "While holding the assembled rod" })),
        { spell: "Detect Evil and Good", condition: "While holding the assembled rod" },
      ]),
      ...this.rodSpells.filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { charges: 1, ...(RodOfSevenParts.DC[spell] ? { dc: RodOfSevenParts.DC[spell] } : {}) })),
      ...(shipped.includes("Detect Evil and Good") ? [] : [itemCast("Detect Evil and Good")]),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.piece) {
      finishOwnUseCasts(this, this.pieceCasts);
      dropOwnUseCastFallbacks(this, this.pieceCasts);
      return;
    }
    setItemCastCharges(this.data, this.rodSpells.map((spell) => ({ spell, charges: 1, ...(RodOfSevenParts.DC[spell] ? { dc: RodOfSevenParts.DC[spell] } : {}) })));
    setItemCastUses(this.data, { unlimited: ["Detect Evil and Good"] });
    dropCastFallbacks(this, [...this.rodSpells, "Detect Evil and Good"]);
    setItemCastDetails(this.data, Object.fromEntries([...this.rodSpells, "Detect Evil and Good"].map((spell) => [
      spell,
      { activation: { type: "action" as const, value: 1, condition: "While holding the assembled rod" } },
    ])));
  }

  override get override(): IDDBOverrideData {
    if (this.piece) return { retainActivityUseSpent: true };
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d4 + 3" }]);
  }

}
