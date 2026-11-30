import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import { itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Ventilating Lungs: you breathe normally in any environment, and have Advantage on saving throws
 * against harmful gases (cloudkill, stinking cloud, inhaled poisons, gaseous breath weapons): an
 * AC5e opt-in on saves, and without AC5e a disabled toggle on every save. Once per dawn (DDB's
 * item use) an action exhales gust of wind at DC 15 with no components; the cast is built when DDB
 * ships no item spell, and the cleanup gives a shipped one the use and DC. The dawn use is set
 * outright: with DDB's item spell the item parse reads the cast as a per-spell use and clears the
 * item's. The parsed utility is replaced by the cast.
 */
export default class VentilatingLungs extends DDBEnricherData {

  static SPELL = "Gust of Wind";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(VentilatingLungs.SPELL)) return [];
    return [itemCast(VentilatingLungs.SPELL, { charges: 1, dc: 15 })];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [{ spell: VentilatingLungs.SPELL, charges: 1, dc: 15 }]);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Ventilating Lungs: Harmful Gases";
    const description = "Advantage on saving throws against harmful gases, such as cloudkill, stinking cloud, inhaled poisons and gaseous breath weapons.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(`optin; name=${name}; description=Against a harmful gas`, 20, "flags.automated-conditions-5e.save.advantage")],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        // per-ability keys: a mode on system.rolls.ability.save is lost on actors with no stored rolls
        changes: DICTIONARY.actor.abilities.map((ability) => helper.advantageAbilitySaveChange(ability.value)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying save.` },
      },
    ];
  }

}
