import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dr Dhrolin's Arcane Enchanter. Enchant is one action whose benefit depends on the item type, so
 * it is three enchant activities (weapon, armor, wondrous item) restricted to that type, each
 * lasting a minute. The ability increase comes from DDB.
 *
 * "Any damage type your spells can deal" is not known when importing, so every damage type is
 * offered (spells such as Ice Knife deal physical damage too). The weapon's extra 1d6 is one damage
 * part carrying all of them, picked when it is rolled. From level 16 it adds `@prof`, which resolves
 * on the wielder: dnd5e parses a JSON damage part into an object before origin replacement runs,
 * and that only substitutes string values. It matches the enchanter's own weapon (bonuses such as
 * an Ioun Stone of Mastery included) and a same-level ally's. Armor resistance is a rider effect per
 * damage type, which the enchanted armor carries to its wearer; at level 16 a second type is a
 * second enchantment on the same armor. The wondrous item's condition advantage is an AC5e opt-in
 * rider. Ending the previous enchantment when a new one is made is left to the player.
 */
export default class ArcaneEnchanter extends DDBEnricherData {

  static DAMAGE_TYPES = [
    "acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic",
    "radiant", "slashing", "thunder",
  ];

  static WONDROUS_RIDER_ID = "ddbArcEnWondrous";

  static resistanceRiderId(damageType: string): string {
    return `ddbArcEnR${utils.capitalize(damageType)}0000000`.slice(0, 16);
  }

  /** Activity data shared by the three Enchant activities: touch, one minute, one item type. */
  static enchantData(restrictions: I5eActivityRestrictions): Partial<I5eEnchantActivity> {
    return {
      range: { units: "touch" },
      duration: { value: "1", units: "minute" },
      restrictions,
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enchant: Weapon",
      type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
      activationType: "action",
      targetType: "self",
      noTemplate: true,
      data: ArcaneEnchanter.enchantData({
        type: "weapon",
        allowMagical: true,
      }),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Enchant: Armor",
          data: ArcaneEnchanter.enchantData({
            type: "equipment",
            categories: ["heavy", "light", "medium"],
            allowMagical: true,
          }),
        },
      },
      {
        duplicate: true,
        overrides: {
          name: "Enchant: Wondrous Item",
          data: ArcaneEnchanter.enchantData({
            type: "equipment",
            categories: ["clothing", "trinket", "wondrous"],
            allowMagical: true,
          }),
        },
      },
    ];
  }

  get weaponEffects(): IDDBEffectHint[] {
    return [
      { bonus: "", label: "1d6", min: null, max: 15 },
      { bonus: "@prof", label: "1d6 + Proficiency Bonus", min: 16, max: null },
    ].map((data) => ({
      type: "enchant",
      name: `Arcane Enchanter: Weapon +${data.label}`,
      activityMatch: "Enchant: Weapon",
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange("{} [Enchanted]", 20, "name"),
        DDBEnricherData.ChangeHelper.unsignedAddChange(
          JSON.stringify({ number: 1, denomination: 6, bonus: data.bonus, types: ArcaneEnchanter.DAMAGE_TYPES }),
          20,
          "activities[attack].damage.parts",
        ),
      ],
      options: {
        description: "This weapon deals extra damage of a type the enchanter's spells can deal.",
      },
      data: {
        flags: {
          ddbimporter: {
            effectIdLevel: { min: data.min, max: data.max },
          },
        },
      },
    }));
  }

  get armorEffects(): IDDBEffectHint[] {
    return ArcaneEnchanter.DAMAGE_TYPES.map((damageType) => {
      const label = `Arcane Enchanter: ${utils.capitalize(damageType)} Resistance`;
      const riderId = ArcaneEnchanter.resistanceRiderId(damageType);
      return [
        {
          name: label,
          changes: [
            DDBEnricherData.ChangeHelper.unsignedAddChange(damageType, 20, "system.traits.dr.value"),
          ],
          options: {
            transfer: true,
            durationSeconds: null,
            expiry: null,
          },
          data: {
            _id: riderId,
          },
        },
        {
          type: "enchant",
          name: label,
          activityMatch: "Enchant: Armor",
          changes: [
            DDBEnricherData.ChangeHelper.overrideChange("{} [Enchanted]", 20, "name"),
          ],
          options: {
            description: `This armor gives its wearer Resistance to ${utils.capitalize(damageType)} damage.`,
          },
          data: {
            flags: {
              ddbimporter: {
                effectRiders: [riderId],
              },
            },
          },
        },
      ] as IDDBEffectHint[];
    }).flat();
  }

  get wondrousEffects(): IDDBEffectHint[] {
    const description = "Advantage on saving throws and ability checks to prevent or end the condition the enchanter chose.";
    const optin = "optin; name=Arcane Enchanter; description=To prevent or end the chosen condition";
    return [
      {
        name: "Arcane Enchanter: Condition Ward",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(optin, 20, "flags.automated-conditions-5e.save.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(optin, 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description,
        },
        data: {
          _id: ArcaneEnchanter.WONDROUS_RIDER_ID,
        },
      },
      {
        type: "enchant",
        name: "Arcane Enchanter: Condition Ward",
        activityMatch: "Enchant: Wondrous Item",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} [Enchanted]", 20, "name"),
        ],
        options: {
          description,
        },
        data: {
          flags: {
            ddbimporter: {
              effectRiders: [ArcaneEnchanter.WONDROUS_RIDER_ID],
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...this.weaponEffects,
      ...this.armorEffects,
      ...this.wondrousEffects,
    ];
  }

}
