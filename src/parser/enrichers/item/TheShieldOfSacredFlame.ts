import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { reactionActivation } from "../data/ActivityShapes";

/**
 * The Shield of Sacred Flame, a Relic of Saint Vitruvio (Dungeons of Drakkenheim): 3 charges
 * (DDB's) regained at dawn, which DDB's record leaves out. When a spellcaster within 60 feet
 * targets you with a spell or includes you in its area, a charge casts counterspell as a reaction,
 * replacing DDB's reaction utility. The relics' heal for a bearer of three is left to the description.
 */
export default class TheShieldOfSacredFlame extends DDBEnricherData {

  // the relics' heal for a bearer of three is left to the description
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static TRIGGER = "When a spellcaster within 60 feet of you targets you with a spell or includes you in the area of a spell";

  static CASTS = [{ spell: "Counterspell", charges: 1 }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...TheShieldOfSacredFlame.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, TheShieldOfSacredFlame.CASTS);
    setItemCastDetails(this.data, {
      Counterspell: { activation: reactionActivation(TheShieldOfSacredFlame.TRIGGER) },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }
}
