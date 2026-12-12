import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/**
 * Obojima Boomerang Expert. The d8 damage die is an enchantment the character importer applies to
 * every boomerang, matched on the two base weapons DDB has (the standard Boomerang and Obojima's
 * own). With AC5e, ranged attacks with a boomerang take no long-range disadvantage. Catching the
 * boomerang is DDB's description activity.
 */
export default class BoomerangExpert extends DDBEnricherData {

  static ACTIVITY_ID = "ddbBoomExpertEn1";

  static EFFECT_ID = "ddbBoomExpertEf1";

  /** The `system.type.baseItem` keys the item parser derives from DDB's boomerang weapon types. */
  static BASE_ITEMS = ["boomerang", "boomerang(obojima)"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      id: BoomerangExpert.ACTIVITY_ID,
      name: "Boomerang Mastery",
      activationType: "special",
      activationCondition: "Applied to your boomerangs on import",
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const baseItems = BoomerangExpert.BASE_ITEMS.map((item) => `'${item}'`).join(", ");
    return [
      {
        type: "enchant",
        name: "Boomerang Expert",
        activityMatch: "Boomerang Mastery",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your damage die for this boomerang is a d8.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("8", 20, "system.damage.base.denomination"),
        ],
        data: {
          _id: BoomerangExpert.EFFECT_ID,
        },
      },
      {
        name: "Boomerang Expert: Long Range",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `noLongDisadvantage; [${baseItems}].includes(item.type?.baseItem)`,
            20,
            "flags.automated-conditions-5e.range",
          ),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const flags: IDDBImporterFlags = this.ddbParser.isMuncher
      ? {}
      : {
        transferEnchantment: {
          targetItemMatches: [
            { field: "system.type.baseItem", value: BoomerangExpert.BASE_ITEMS },
          ],
          effectId: BoomerangExpert.EFFECT_ID,
          activityId: BoomerangExpert.ACTIVITY_ID,
        },
      };
    return {
      data: {
        flags: {
          ddbimporter: flags,
        },
      },
    };
  }

}
