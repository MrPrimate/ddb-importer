import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, noExtraAttackDamage, offMidiHitPath, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { feetRange, selfEnchant } from "../data/ActivityShapes";

/**
 * Snuff (The Griffon's Saddlebag: Book One): a +1 sickle (DDB's bonus) that, once attuned, deals an extra
 * 1d6 Psychic damage on a hit (Shadow Edge, an attunement-gated damage enchantment in place of DDB's
 * always-on part). A Magic action turns it into a shadow scythe (Scythe Form, a self-enchantment adding
 * Two-Handed and Reach and a second 1d6 Psychic, so 2d6); a Bonus Action reverts it. Once per dusk (DDB's
 * use), a Magic action puts out nonmagical flames within 60 feet and dispels spell-made light there (Snuff
 * Out the Light). DDB's record carries the scythe's Two-Handed, Reach and 10-foot range on the sickle, so the
 * base form drops them.
 */
export default class Snuff extends WeaponProperties {

  static SCYTHE = "Scythe Form";

  static SNUFF = "Snuff Out the Light";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      {
        init: { name: Snuff.SCYTHE, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "action",
          activationCondition: "Draw your hand over the handle: the sickle extends into a scythe wreathed in shadow. A Bonus Action returns it to its sickle form (use this again, as a Bonus Action while it is a scythe)",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          requireMagic: true,
          data: {
            enchant: selfEnchant(),
          },
        },
      },
      offMidiHitPath(itemFeature(Snuff.SNUFF, {
        activationType: "action",
        charges: "1",
        range: feetRange("60"),
        condition: "Speak the command word while holding the weapon: nonmagical flames within 60 feet go out, and each area of Bright or Dim Light there created by a spell is dispelled as if targeted by dispel magic (+4 spellcasting ability modifier)",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      weaponDamageEnchantment(
        "Snuff: Shadow Edge",
        [weaponDamageBonus(this, "1d6[psychic]")],
        { description: "While you are attuned to it, the weapon deals an extra 1d6 Psychic damage on a hit." },
      ),
      {
        name: "Snuff: Scythe Form",
        type: "enchant",
        activityMatch: Snuff.SCYTHE,
        changes: [
          helper.overrideChange("{} (Scythe)", 20, "name"),
          helper.overrideChange("Return to Sickle Form", 20, "activities[enchant].name"),
          helper.overrideChange("bonus", 20, "activities[enchant].activation.type"),
          helper.unsignedAddChange("-lgt", 20, "system.properties"),
          helper.unsignedAddChange("two", 20, "system.properties"),
          helper.unsignedAddChange("rch", 20, "system.properties"),
          helper.overrideChange("10", 20, "system.range.reach"),
          weaponDamageBonus(this, "1d6[psychic]"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "The weapon is a shadow-wreathed scythe with the Two-Handed and Reach properties, and its extra Psychic damage on a hit is 2d6.",
        },
        data: { _id: utils.namedIDStub("Snuff Scythe Form", { prefix: "ench", postfix: "ef" }) },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; range?: { value?: number | null; reach?: number | null } };
        system.properties = (system.properties ?? []).filter((property) => !["rch", "two"].includes(property));
        if (system.range) {
          system.range.value = 5;
          system.range.reach = null;
        }
      },
    };
  }

}
