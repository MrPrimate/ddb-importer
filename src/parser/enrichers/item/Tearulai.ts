import DDBEnricherData from "../data/DDBEnricherData";
import SwordOfSharpness from "./SwordOfSharpness";
import { itemActivity, itemCast, itemUses, litWeaponEnchantment, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Tearulai (Waterdeep: Dungeon of the Mad Mage), a sentient sword of sharpness: hitting an object
 * maximises the weapon dice (the Sword of Sharpness enricher), and DDB's 14 slashing on a 20 is the
 * parser's natural-twenty handling, as on the other swords of sharpness (a critical bonus, or a
 * damage activity with the setting off); the follow-up d20 for a lost limb is its own roll. Its
 * command word toggles a light (bright 10 feet, dim 10 more). 6 charges (1d4 + 2 back at dawn) cast
 * fly (2), polymorph (3) or transport via plants (4), built when DDB ships no item spell.
 */
export default class Tearulai extends SwordOfSharpness {

  static LIGHT = "Command Word Light";

  static CASTS = [
    { spell: "Fly", charges: 2 },
    { spell: "Polymorph", charges: 3 },
    { spell: "Transport via Plants", charges: 4 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...super.additionalActivities,
      this.#evilAttunement(),
      itemActivity("Lop Off a Limb", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After a 20 on the attack roll against a creature: on another 20 you lop off a limb (the GM's effect)",
        data: { roll: { formula: "1d20", prompt: false, visible: true, name: "Lop Off a Limb" } },
      }),
      ...Tearulai.CASTS.filter((cast) => !shipped.includes(cast.spell)).map(({ spell, charges }) => itemCast(spell, { charges })),
      itemActivity(Tearulai.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        activationCondition: "Speak the sword's command word",
        noeffect: false,
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: { value: "", units: "spec", special: "Until you speak the command word again or sheathe the sword" },
        },
      }),
    ];
  }

  // an evil creature trying to attune takes 20 psychic damage, so the activity shows while unattuned
  #evilAttunement(): IDDBAdditionalActivity {
    const parts = [DDBEnricherData.basicDamagePart({ customFormula: "20", types: ["psychic"] })];
    return itemActivity("Evil Attunement", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      activationCondition: "An evil creature that tries to attune to the sword",
      data: {
        damage: { includeBase: false, parts },
        duration: { value: "", units: "inst", special: "", override: true },
        visibility: { requireMagic: false },
      },
    }, {
      generateDamage: true,
      damageParts: parts,
    });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      ...litWeaponEnchantment({
        name: "Tearulai: Glow",
        activity: Tearulai.LIGHT,
        endName: "Put Out the Light",
        changes: [],
        light: { bright: 10, dim: 20, color: "#7fe0a0" },
        description: "The emerald blade sheds bright light in a 10-foot radius and dim light for an additional 10 feet.",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d4 + 2" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, Tearulai.CASTS);
  }

}
