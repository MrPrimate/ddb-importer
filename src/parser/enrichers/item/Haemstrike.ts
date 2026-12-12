import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, weaponRange } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityDuration, activityRoll, activityTemplate, feetRange, selfRange, visibilityPatch } from "../data/ActivityShapes";

/**
 * Haemstrike (Heliana's Guide to Monster Hunting: Part 1), every weapon record. DDB's magic bonus
 * stands (+1 Rare, +2 Very Rare); the increase to +3 against a ferrous target, or the Uncommon's whole
 * +2, is an AC5e opt-in on this weapon's attack and damage rolls. The Optional Attunement properties
 * are hidden until attuned: Attraction (DC 13, 15 or 16 Strength save, pulled 15 feet), Rare's
 * Magnetic Shockwave (Dexterity save, 1d6 cold and 1d6 piercing around the target, half on a success)
 * and Very Rare's Dragon's Roar (Wisdom save or Frightened until the end of your next turn).
 * Attunement Strain is the d4 rolled after each one. DDB's unsuffixed record reads as Uncommon.
 */
export default class Haemstrike extends WeaponProperties {

  static ROAR = "Dragon's Roar";

  static ATTUNED = { visibility: visibilityPatch({ requireAttunement: true }) } as Partial<I5eActivity>;

  tier<T>(values: { uncommon: T; rare: T; "very rare": T }): T {
    return rarityValue(this.recordName, values);
  }

  get dc(): string {
    return this.tier({ uncommon: "13", rare: "15", "very rare": "16" });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const weight = this.tier({ uncommon: "300", rare: "600", "very rare": "1,000" });
    const size = this.tier({ uncommon: "Large", rare: "Huge", "very rare": "Gargantuan" });
    const ferrous = "A creature made of ferrous metal or wearing ferrous armor has Disadvantage on the save";
    const result: IDDBAdditionalActivity[] = [
      itemProperty("Attraction", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], dc: this.dc },
        activationType: "bonus",
        condition: `Point the weapon at a target within 30 feet: an object under ${weight} pounds, or a creature that fails, is pulled up to 15 feet towards you. ${ferrous}; ${size} or larger creatures succeed automatically`,
        range: feetRange("30"),
        noeffect: true,
        data: Haemstrike.ATTUNED,
      }),
    ];
    if (rarityAtLeast(this.recordName, "rare", "uncommon")) {
      result.push(itemProperty("Magnetic Shockwave", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: this.dc },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["cold"] }),
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["piercing"] }),
        ],
        onSave: "half",
        condition: `Once per turn when you hit a target with the weapon: each creature other than you within 5 feet of the target. ${ferrous}`,
        template: activityTemplate({ type: "radius", size: "5" }),
        range: weaponRange(this),
        noeffect: true,
        data: Haemstrike.ATTUNED,
      }));
    }
    if (rarityAtLeast(this.recordName, "very rare", "uncommon")) {
      result.push(itemProperty(Haemstrike.ROAR, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: this.dc },
        activationType: "bonus",
        condition: "While holding the weapon: each creature other than you within 15 feet of you",
        template: activityTemplate({ type: "radius", size: "15" }),
        range: selfRange(),
        data: { ...Haemstrike.ATTUNED, duration: activityDuration({ units: "round", value: "1" }) },
      }));
    }
    result.push(itemFeature("Attunement Strain", {
      condition: "After you activate an Optional Attunement property: on a 1, those properties can't be activated until the next dawn",
      roll: activityRoll({ formula: "1d4", name: "Strain" }),
    }));
    foundry.utils.setProperty(result[result.length - 1], "overrides.data.visibility.requireAttunement", true);
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = this.tier({ uncommon: "2", rare: "2", "very rare": "1" });
    const condition = `optin; bonus=${bonus}; ${helper.ac5eSelfItemCondition()} && hasAttack; name=Haemstrike: Ferrous Target; description=The target is made of ferrous metal or wears ferrous armor`;
    const result: IDDBEffectHint[] = [
      {
        name: "Haemstrike: Ferrous Target",
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description: `+${bonus} to attack and damage rolls with Haemstrike against a target made of ferrous metal or wearing ferrous armor.` },
        ac5eChanges: [
          helper.ac5eChange(condition, 20, "flags.automated-conditions-5e.attack.bonus"),
          helper.ac5eChange(condition, 20, "flags.automated-conditions-5e.damage.bonus"),
        ],
      },
    ];
    if (rarityAtLeast(this.recordName, "very rare", "uncommon")) {
      result.push({
        name: "Frightened",
        activityMatch: Haemstrike.ROAR,
        statuses: ["Frightened"],
        options: { transfer: false, expiry: "sourceEnd" },
      });
    }
    return result;
  }

}
