import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, litWeaponEnchantment } from "./_ItemActivities";
import { actionActivation, activityRange, attackPatch, damagePatch, durationPatch, instantDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Azuredge (Waterdeep: Dragon Heist): a +3 battleaxe. Its extra 2d6 radiant against fiends and
 * undead is a damage activity for any hit, melee or hurled (DDB's restricted melee attack is
 * replaced). Hurling spends 1 of its 3 charges (all back at dawn) on a ranged attack at 60 feet
 * (long range 180 in the range text, as dnd5e's activity range has none), the axe flying back at the
 * end of the turn; Illumination is an action toggling a blue glow (bright 30 feet, dim 30 more), a
 * self enchantment with a light rider. The attacks are instantaneous (the parse read the turn the
 * axe returns).
 */
export default class Azuredge extends DDBEnricherData {

  static GLOW = "Illumination";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return { data: { duration: instantDuration() } };
  }

  #hurl(): IDDBAdditionalActivity {
    const name = "Hurl";
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        includeBaseDamage: true,
        activationOverride: actionActivation("The axe flies back to your hand or space at the end of the turn"),
        noeffect: true,
      },
      overrides: {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        noeffect: true,
        allowCritical: true,
        // the charges only work for the attuned wielder
        requireMagic: true,
        data: {
          attack: attackPatch({ type: "ranged", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [] }),
          range: activityRange({ units: "ft", value: "60", special: "Long range 180 feet" }),
          duration: instantDuration(),
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const radiant = [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["radiant"] })];
    return [
      this.#hurl(),
      itemActivity("Blue Flames", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: "When you hit a fiend or an undead with the axe, melee or hurled",
        targetType: "creature",
        targetCount: 1,
        allowCritical: true,
        data: {
          damage: damagePatch({ includeBase: false, parts: radiant }),
          range: activityRange({ units: "spec", value: "", special: "The creature you hit" }),
          duration: instantDuration(),
        },
      }, {
        generateDamage: true,
        damageParts: radiant,
      }),
      itemActivity(Azuredge.GLOW, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        activationCondition: "While holding the axe",
        noeffect: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you quench the glow" }),
        },
      }, {
        activationOverride: actionActivation(),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Azuredge: Glow",
      activity: Azuredge.GLOW,
      endName: "Quench the Glow",
      changes: [],
      light: { bright: 30, dim: 60, color: "#4a8cff" },
      description: "The axe glows blue, shedding bright light in a 30-foot radius and dim light for an additional 30 feet.",
    });
  }

}
