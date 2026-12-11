import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses, noExtraAttackDamage, offMidiHitPath, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { activityTemplate, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Voltedge (The Griffon's Saddlebag: Book One), every sword record: an extra 1d6 Lightning on a hit
 * (Arcing Blade, an attunement-gated damage enchantment in place of DDB's dice on the attack). Once per
 * dawn a Magic action fires a 60-foot by 5-foot Line of lightning: DC 15 Dexterity save, 4d6 Lightning,
 * half on a success (Lightning Beam, in place of DDB's parsed save, on the item's use). The homebrew
 * greatsword of the same name gets no enricher (homebrew records are never enriched).
 */
export default class Voltedge extends WeaponProperties {

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty("Lightning Beam", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "While holding the sword: unleash a concentrated beam of lightning from the blade",
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["lightning"] })],
        onSave: "half",
        template: activityTemplate({ type: "line", size: "60", width: "5" }),
        range: selfRange(),
        charges: "1",
        noeffect: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponDamageEnchantment(
        "Voltedge: Arcing Blade",
        [weaponDamageBonus(this, "1d6[lightning]")],
        { description: "The sword deals an extra 1d6 Lightning damage on a hit." },
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
