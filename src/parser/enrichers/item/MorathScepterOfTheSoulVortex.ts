import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemProperty, litWeaponEnchantment } from "./_ItemActivities";

/**
 * Morath, Scepter of the Soul Vortex: while its flames are lit, an action makes a ranged spell
 * attack with the wielder's spell attack bonus out to 30 feet, a phantasmal skull dealing 3d8
 * necrotic on a hit, for no charges. Hitting a creature heals the wielder half the necrotic damage
 * dealt, which no formula knows after resistances, so it heals 0 plus the situational bonus. The
 * curse's successful save moves your soul into the rod "as if you had cast the magic jar spell", an
 * outcome of dying cursed rather than a spell the wielder casts. A bonus action snuffs out or
 * relights the green flames (bright light 20 feet, dim 20 more): a self enchantment whose light
 * rides on the wielder. Bestow Greater Curse is once per dawn, and reducing a humanoid to 0 hit
 * points gives the rod back a charge.
 */
export default class MorathScepterOfTheSoulVortex extends DDBEnricherData {

  static FLAMES = "Light the Flames";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Phantasmal Skull",
      activationType: "action",
      activationCondition: "While the rod's flames are lit",
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "creature",
      targetCount: 1,
      overrideTarget: true,
      overrideRange: true,
      rangeType: "ft",
      rangeValue: 30,
      allowCritical: true,
      // the parse already read the 3d8 from the text; one part, typed necrotic
      removeDamageParts: true,
      damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["necrotic"] })],
      data: {
        attack: { ability: "spellcasting", type: { value: "ranged", classification: "spell" } },
        duration: { value: "", units: "inst", special: "", override: true },
        // the rod's magic, not a weapon attack, so an unattuned holder has no skull
        visibility: { requireMagic: true },
      },
    };
  }

  // dnd5e takes an attack's proficiency from its item even for a spell attack, and a rod has none,
  // so the skull would roll without the wielder's proficiency bonus
  override get override(): IDDBOverrideData {
    return { data: { system: { proficient: 1 } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const heal = itemProperty("Phantasmal Skull: Siphon", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "When the skull hits a creature: regain hit points equal to half the necrotic damage dealt (enter it as the situational bonus)",
      selfTarget: true,
      noeffect: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    });
    return [
      {
        ...heal,
        build: {
          ...heal.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
        },
      },
      itemActivity(MorathScepterOfTheSoulVortex.FLAMES, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "While holding the rod: mentally relight the flames, which erupt whenever you hold it until you snuff them out",
        data: {
          enchant: { self: true },
          restrictions: { type: "equipment", allowMagical: true },
          duration: { value: "", units: "spec", special: "Until you snuff out the flames or stop holding the rod", override: true },
        },
      }),
      itemFeature("Bestow Greater Curse", {
        period: "dawn",
        condition: "When you cast bestow curse while holding the rod, from the rod or a spell slot: the target makes the save with disadvantage, and on a failure is cursed by all four of the spell's options at once",
      }),
      itemActivity("Regain Charge", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When you reduce a humanoid to 0 hit points, the rod regains 1 expended charge",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-1",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Morath: Green Flames",
      activity: MorathScepterOfTheSoulVortex.FLAMES,
      endName: "Snuff the Flames",
      changes: [],
      light: { bright: 20, dim: 40, color: "#5dff7a", animation: "torch" },
      description: "An eerie green flame burns at the head of the rod, shedding bright light in a 20-foot radius and dim light for an additional 20 feet.",
    });
  }

  override get ignoredDescriptionSpells(): string[] {
    return ["Magic Jar"];
  }

}
