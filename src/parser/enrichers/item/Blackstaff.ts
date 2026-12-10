import DDBEnricherData from "../data/DDBEnricherData";
import StaffOfPower from "./StaffOfPower";
import {
  itemActivity,
  itemCast,
  itemCheck,
  itemUses,
  noExtraAttackDamage,
  setItemCastCharges,
  setItemCastDetails,
  shippedItemSpellNames,
} from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * The Blackstaff (Waterdeep: Dragon Heist) has the properties of a staff of power: its 20 charges
 * (2d8 + 4 back at dawn, which DDB's record lacks), Power Strike, Retributive Strike and the staff's
 * spells at their charge costs (built when DDB ships no item spell), plus its own: Animate Walking
 * Statues (an action, a charge per statue), Dispel Magic (a bonus action, touch, 1 charge; the cast
 * is DDB's item spell or the one read from the description), Drain
 * Magic (a bonus action after a melee hit on a creature that uses spell slots, 1 charge) and Master
 * of Enchantment (an Arcana check, DC 10 + the enchantment's level). DDB's Power Strike modifier
 * lands on every hit as 1d6 force, so the attack loses it; Power Strike spends the charge.
 */
export default class Blackstaff extends StaffOfPower {

  static CASTS = [
    { spell: "Cone of Cold", charges: 5 },
    { spell: "Fireball", charges: 5, level: 5 },
    { spell: "Globe of Invulnerability", charges: 6 },
    { spell: "Hold Monster", charges: 5 },
    { spell: "Levitate", charges: 2 },
    { spell: "Lightning Bolt", charges: 5, level: 5 },
    { spell: "Magic Missile", charges: 1 },
    { spell: "Ray of Enfeeblement", charges: 1 },
    { spell: "Wall of Force", charges: 5 },
    { spell: "Dispel Magic", charges: 1 },
  ];

  // casts the item parser reads from the description, so additionalActivities builds none; the
  // cleanup settles their charges with the rest
  static DESCRIPTION_CASTS = ["Dispel Magic"];

  // the staff of power's Retributive Strike bands, which the Blackstaff's own text only refers to
  // (the 2014 SRD staff of power), for the inherited Retributive Strike to read
  static RETRIBUTIVE_STRIKE = "Retributive Strike. You can use an action to break the staff. Each creature in a 30-foot-radius sphere must make a DC 17 Dexterity saving throw. On a failed save, a creature takes 8 times the number of charges within 10 feet, 6 times the number of charges at 11 to 20 feet and 4 times the number of charges at 21 to 30 feet, or half as much on a success. You take force damage equal to 16 times the number of charges unless you escape to another plane.";

  override get text(): string {
    return `${super.text} ${Blackstaff.RETRIBUTIVE_STRIKE}`;
  }

  override get activity(): IDDBActivityData {
    return { ...super.activity, ...noExtraAttackDamage() };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const casts = Blackstaff.CASTS
      .filter((cast) => !Blackstaff.DESCRIPTION_CASTS.includes(cast.spell) && !shipped.includes(cast.spell))
      .map(({ spell, ...options }) => itemCast(spell, options));
    return [
      ...super.additionalActivities,
      ...casts,
      itemActivity("Animate Walking Statues", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "In Waterdeep: one statue animated or deactivated per charge; it obeys Khelben's spirit",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        addScalingMode: "amount",
        addScalingFormula: "1",
        addConsumptionScalingMax: "@item.uses.max",
      }, {
        activationOverride: { type: "action", value: 1, condition: "" },
      }),
      itemActivity("Drain Magic", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When you hit a creature that uses spell slots with a melee attack: it expends its highest-level slot",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        targetType: "creature",
        targetCount: 1,
        data: { range: specialRange("The creature you hit") },
      }, {
        activationOverride: { type: "bonus", value: 1, condition: "" },
      }),
      this.#masterOfEnchantment(),
    ];
  }

  // an Arcana check of your own, not one against a creature in reach
  #masterOfEnchantment(): IDDBAdditionalActivity {
    const check = itemCheck("Master of Enchantment", {
      ability: "int",
      skill: "arc",
      // DC 10 + the spell's level, which only the cast knows
      dc: "",
      activationType: "special",
      self: true,
      condition: "When you cast an enchantment spell of 1st level or higher while holding the staff: DC 10 + the spell's level; on a success no slot is spent",
    });
    return check;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "20", [{ period: "dawn", type: "formula", formula: "2d8 + 4" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, Blackstaff.CASTS);
    setItemCastDetails(data, {
      "Dispel Magic": {
        activation: { type: "bonus", value: 1, condition: "Touch with the staff; an unwilling creature must be hit with a melee attack first" },
        range: { value: "", units: "touch" },
      },
    });
  }

}
