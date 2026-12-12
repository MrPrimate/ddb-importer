import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, equipmentRestrictions, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Magik Oil (Heliana's Guide to Monster Hunting: Part 2), a socketed augment. Socketed on a weapon,
 * its damage becomes magical (an enchantment adding the Magical property); on armor, it removes the
 * armor's Disadvantage on Dexterity (Stealth) checks (an enchantment removing that property). The
 * resistance to acid and fire it gives the socketed item's material is described.
 */
export default class MagikOil extends DDBEnricherData {

  static WEAPON = "Socket on a Weapon";

  static ARMOR = "Socket on Armor";

  static CONDITION = "Socket the oil on an item: metal can't be corroded by acid and wood or cloth stops being flammable, unless overcome by strong magic (a spell of 6th level or higher)";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MagikOil.WEAPON,
      activationType: "special",
      activationCondition: MagikOil.CONDITION,
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
        duration: activityDuration({ units: "perm", special: "While socketed" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(MagikOil.ARMOR, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: MagikOil.CONDITION,
        data: {
          restrictions: equipmentRestrictions({ categories: ["light", "medium", "heavy"], allowMagical: true }),
          duration: activityDuration({ units: "perm", special: "While socketed" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: "Magik Oil: Weapon",
        activityMatch: MagikOil.WEAPON,
        changes: [
          helper.overrideChange("{} (Magik Oil)", 30, "name"),
          helper.unsignedAddChange("mgc", 20, "system.properties"),
        ],
        options: { durationSeconds: null, expiry: null, description: "The socketed weapon's damage is magical." },
        data: { _id: utils.namedIDStub("Magik Oil Weapon", { prefix: "ench", postfix: "ef" }) },
      },
      {
        type: "enchant",
        name: "Magik Oil: Armor",
        activityMatch: MagikOil.ARMOR,
        changes: [
          helper.overrideChange("{} (Magik Oil)", 30, "name"),
          helper.subtractChange("stealthDisadvantage", 20, "system.properties"),
        ],
        options: { durationSeconds: null, expiry: null, description: "The oil lubricates the socketed armor's joints: it no longer imposes Disadvantage on Dexterity (Stealth) checks." },
        data: { _id: utils.namedIDStub("Magik Oil Armor", { prefix: "ench", postfix: "ef" }) },
      },
    ];
  }

}
