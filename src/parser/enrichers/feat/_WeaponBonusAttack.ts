import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, durationPatch } from "../data/ActivityShapes";

interface IWeaponBonusAttackOptions {
  /** Base item keys from `DDBItem.#generateBaseItem` the enchantment is applied to on import. */
  baseItems: string[];
  enchantId: string;
  effectId: string;
  riderId: string;
  enchantName: string;
  riderName: string;
  activationType: TActivationCost;
  activationCondition: string;
  damageType: string;
  description: string;
}

/**
 * A feat's extra weapon attack with a d4 damage die, attached to the weapon itself: an enchant
 * activity whose enchantment rides an attack onto the weapon, applied on import to every owned
 * weapon whose base item matches. On the weapon the attack follows the weapon's own ability
 * choice (finesse) and to-hit magic; dnd5e adds a weapon's magical bonus only to its base damage,
 * so the d4 part names it, as firearm damage does.
 */
export default class _WeaponBonusAttack {

  static enchantActivity(options: IWeaponBonusAttackOptions): IDDBActivityData {
    return {
      id: options.enchantId,
      name: options.enchantName,
      activationType: "special",
      activationCondition: "Applied on import; use it on a newly gained weapon",
      data: {
        restrictions: {
          type: "weapon",
          allowMagical: true,
        },
        duration: durationPatch({ units: "perm", override: true }),
      },
    };
  }

  static riderActivity(options: IWeaponBonusAttackOptions): IDDBAdditionalActivity {
    return {
      id: options.riderId,
      init: {
        name: options.riderName,
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        id: options.riderId,
      },
      build: {
        generateAttack: true,
        generateActivation: true,
        generateDamage: true,
        generateRange: false,
        generateTarget: true,
        // blank ability: on the weapon dnd5e offers the weapon's own abilities
        attackOverride: {
          ability: "",
          type: { value: "melee", classification: "weapon" },
        },
        activationOverride: activityActivation({
          type: options.activationType,
          value: 1,
          condition: options.activationCondition,
        }),
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        data: {
          damage: {
            includeBase: false,
            parts: [
              DDBEnricherData.basicDamagePart({
                number: 1,
                denomination: 4,
                bonus: "@mod + @item.magicalBonus",
                types: [options.damageType],
              }),
            ],
          },
          duration: durationPatch({ units: "inst", override: true }),
        },
      },
    };
  }

  static enchantEffect(options: IWeaponBonusAttackOptions): IDDBEffectHint {
    return {
      type: "enchant",
      name: options.enchantName,
      activityMatch: options.enchantName,
      options: {
        durationSeconds: null,
        expiry: null,
        description: options.description,
      },
      data: {
        _id: options.effectId,
        flags: {
          ddbimporter: {
            activityRiders: [options.riderId],
            effectRiders: [],
          },
        },
      },
    };
  }

  static transferFlags(options: IWeaponBonusAttackOptions, isMuncher = false): IDDBOverrideData {
    const flags: IDDBImporterFlags = isMuncher
      ? {}
      : {
        transferEnchantment: {
          targetItemMatches: [
            { field: "system.type.baseItem", value: options.baseItems },
          ],
          effectId: options.effectId,
          activityId: options.enchantId,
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
