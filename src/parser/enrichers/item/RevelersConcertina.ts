import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Reveler's Concertina (Tasha's Cauldron of Everything), as the official copy: +2 to the save DC of
 * your bard spells while holding it (dnd5e has no DC bonus limited to one caster's spells, so the
 * effect raises every spell DC), and Otto's irresistible dance cast from it once per dawn on the
 * item's use (the cast is DDB's item spell or the one read from the description).
 */
export default class RevelersConcertina extends DDBEnricherData {

  static SPELL = "Otto's Irresistible Dance";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reveler's Concertina: Bard Spell DC",
        options: {
          transfer: true,
          description: "+2 to the saving throw DC of your bard spells while holding the concertina. dnd5e applies it to all your spells; disable it for another class's spells.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.bonuses.spell.dc"),
        ],
      },
    ];
  }

  /** A shipped spell clears the item's uses; the cast spends this daily use. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  /** The cast spends the item's daily use, rather than a use of its own. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: RevelersConcertina.SPELL, charges: 1 }]);
  }

}
