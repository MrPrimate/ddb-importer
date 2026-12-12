import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityDuration, durationPatch, selfEnchant, specialRange, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Tail's End (Heliana's Guide to Monster Hunting: Part 2), every sword record. Split at the Seams
 * (a bonus action) is a self-enchantment turning the sword into a whip (1d4 slashing, Finesse and
 * Reach, the whip's Slow mastery, the sword's properties dropped) until it is used again.
 * Unquenchable Thirst, on a roll of 20 with an attack, is a DC 15 (Very Rare 16) Constitution save
 * for 6d6 (10d6) necrotic, half on a success, desiccating a creature that fails for 1 minute (save
 * ends at the end of each turn): it takes 1d4 (Very Rare 1d8) extra slashing damage whenever it
 * takes bludgeoning, force, piercing, slashing or thunder damage, an AC5e bonus granted on attack
 * damage and described otherwise. DDB's unsuffixed record reads as Rare.
 */
export default class TailsEnd extends WeaponProperties {

  static TRIGGER_TYPES = ["bludgeoning", "force", "piercing", "slashing", "thunder"];

  static SPLIT = "Split at the Seams";

  static THIRST = "Unquenchable Thirst";

  /** DDB's unsuffixed catalogue record is ammunition, with no blade to split. */
  get isWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon";
  }

  get veryRare(): boolean {
    return rarityAtLeast(this.recordName, "very rare", "rare");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dice = rarityValue(this.recordName, { rare: 6, "very rare": 10 });
    const result: IDDBAdditionalActivity[] = [
      itemProperty(TailsEnd.THIRST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: rarityValue(this.recordName, { rare: "15", "very rare": "16" }) },
        damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 6, types: ["necrotic"] })],
        onSave: "half",
        condition: "You roll a 20 on an attack roll with this weapon. No effect on a creature without skin or immune to necrotic damage",
        range: specialRange("The creature you hit"),
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
    if (this.isWeapon) {
      result.unshift(itemActivity(TailsEnd.SPLIT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Press the button on the hilt: the blade's sections detach, joined by the chain. Use it again to reform the sword",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you reform the sword as a bonus action" }),
        },
      }));
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const swordProperties = ["fin", "hvy", "lgt", "two", "ver"];
    const whip: IDDBEffectHint[] = !this.isWeapon ? [] : [
      {
        name: "Whip Form",
        type: "enchant",
        activityMatch: TailsEnd.SPLIT,
        changes: [
          helper.overrideChange("{} (Whip Form)", 20, "name"),
          helper.overrideChange("whip", 20, "system.type.baseItem"),
          helper.overrideChange("1", 20, "system.damage.base.number"),
          helper.overrideChange("4", 20, "system.damage.base.denomination"),
          helper.addChange("slashing", 20, "system.damage.base.types"),
          helper.addChange("-piercing", 21, "system.damage.base.types"),
          ...swordProperties.map((property) => helper.addChange(`-${property}`, 20, "system.properties")),
          helper.addChange("fin", 21, "system.properties"),
          helper.addChange("rch", 21, "system.properties"),
          helper.overrideChange("slow", 20, "system.mastery"),
          helper.overrideChange("Reform the Sword", 20, "activities[enchant].name"),
        ],
        options: {
          showIcon: 2,
          durationSeconds: null,
          expiry: null,
          description: "The blade is split into chained sections: the weapon has the properties of a whip (1d4 slashing, Finesse, Reach) until you reform it as a bonus action.",
        },
        data: { _id: utils.namedIDStub("Whip Form", { prefix: "ench", postfix: "ef" }) },
      },
    ];
    const die = this.veryRare ? "1d8" : "1d4";
    return [
      ...whip,
      {
        name: "Desiccated",
        activityMatch: TailsEnd.THIRST,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `The creature's skin is dry and brittle: it takes an extra ${die} slashing damage whenever it takes bludgeoning, force, piercing, slashing or thunder damage. It repeats the save at the end of each of its turns, ending the effect on a success.`,
        },
        // AC5e covers the rider on attack damage of the trigger types; other damage is described
        ac5eChanges: [
          helper.ac5eChange(`bonus=${die}[slashing]; hasAttack && (${TailsEnd.TRIGGER_TYPES.map((type) => `damageTypes.${type}`).join(" || ")}); name=Desiccated`, 20, "flags.automated-conditions-5e.grants.damage.bonus"),
        ],
      },
    ];
  }

}
