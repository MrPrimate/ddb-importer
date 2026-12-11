import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemActivity,
  itemCast,
  litWeaponEnchantment,
  setItemCastDetails,
  setItemCastUses,
  shippedItemSpellNames,
} from "./_ItemActivities";
import { durationPatch, limitedUses } from "../data/ActivityShapes";

/**
 * Bookmark (Tomb of Annihilation), Artus Cimber's +3 dagger: while it is drawn, a bonus action
 * activates one property. The gem's light (a self enchantment dnd5e toggles off on the next use,
 * its token light riding along as an effect on the wielder) and the compass are at will; dimension door, and
 * compulsion (DC 15, 90 feet, spiders that are beasts only), are each cast once per dawn from their
 * own use, so the one item use the text parse gives the dagger goes. The casts are built when DDB
 * ships no item spell, and in cleanup every cast, DDB's too, gets its use, the bonus action, and
 * compulsion's range, target condition and DC.
 */
export default class Bookmark extends DDBEnricherData {

  static LIGHT = "Gem Light";

  static CASTS: Record<string, { dc?: number }> = {
    "Dimension Door": {},
    "Compulsion": { dc: 15 },
  };

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the builder writes the activation condition into this object, so each activity needs its own
    const bonus = () => ({ activationOverride: { type: "bonus" as const, value: 1, condition: "" } });
    const shipped = shippedItemSpellNames(this);
    const casts = Object.entries(Bookmark.CASTS)
      .filter(([spell]) => !shipped.includes(spell))
      .map(([spell, { dc }]) => itemCast(spell, { dc, perPeriod: "dawn" }));
    return [
      itemActivity(Bookmark.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        activationCondition: "While the dagger is drawn",
        noeffect: false,
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: durationPatch({ units: "spec", value: "", special: "Until you make the gem go dark" }),
        },
      }, bonus()),
      itemActivity("Compass", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "While the dagger is drawn: resting on your palm, it points north",
      }, bonus()),
      ...casts,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Bookmark: Gem Light",
      activity: Bookmark.LIGHT,
      endName: "Darken the Gem",
      changes: [],
      light: { bright: 20, dim: 40, color: "#5b8cff" },
      description: "The blue gem in the pommel sheds bright light in a 20-foot radius and dim light for an additional 20 feet.",
    });
  }

  // each property has its own once-per-dawn use; a re-import keeps the spent ones
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: Object.keys(Bookmark.CASTS) });
    setItemCastDetails(data, {
      "Dimension Door": {
        activation: { type: "bonus", value: 1, condition: "While the dagger is drawn" },
      },
      "Compulsion": {
        activation: { type: "bonus", value: 1, condition: "While the dagger is drawn; it targets only spiders that are beasts" },
        range: { value: "90", units: "ft" },
        dc: 15,
      },
    });
  }

}
