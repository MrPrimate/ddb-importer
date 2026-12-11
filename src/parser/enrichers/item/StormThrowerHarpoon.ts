import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  itemFeature,
  itemProperty,
  offMidiHitPath,
  weaponDamageBonus,
  weaponDamageEnchantment,
  weaponRange,
  weaponStrike,
} from "./_ItemActivities";
import { activityTemplate } from "../data/ActivityShapes";

/**
 * Storm Thrower Harpoon (The Griffon's Saddlebag: Book One): a +3 trident whose ranged attacks deal an
 * extra 1d8 Lightning on a hit (Charged Throw, an attunement-gated damage enchantment in place of DDB's
 * Restriction attack); its chain pulls it back as a Bonus Action (Pull Back). Once per dawn (DDB's use),
 * right after hitting a creature open to the sky, lightning strikes it and each creature within 5 feet:
 * DC 16 Dexterity, 6d10 Lightning, half on a success (Call Lightning). A Magic action makes a ranged
 * attack to impale a creature no more than one size larger (Impale); on a hit it makes a DC 17 Strength
 * save or is pulled up to 20 feet toward you (Impale: Pull).
 */
export default class StormThrowerHarpoon extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const impale = weaponStrike("Impale", {
      parts: [],
      condition: "A ranged attack with the trident against a creature no more than one size larger than you. On a hit, it saves against being pulled (Impale: Pull)",
      requireMagic: true,
    });
    foundry.utils.setProperty(impale, "overrides.data.attack.type", { value: "ranged", classification: "weapon" });
    return [
      offMidiHitPath(itemFeature("Pull Back", {
        activationType: "bonus",
        condition: "Immediately after a ranged attack with the trident hits or misses: pull it back to your hand by its chain",
      })),
      offMidiHitPath(itemProperty("Call Lightning", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        charges: "1",
        condition: "Immediately after you hit a creature with the trident, if it is unobstructed from the sky: a bolt strikes it and each creature within 5 feet of it. A creature submerged in water or wearing metal armor has Disadvantage on the save, and you have Immunity to this damage",
        save: { ability: ["dex"], dc: "16" },
        onSave: "half",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 10, types: ["lightning"] })],
        template: activityTemplate({ type: "radius", size: "5" }),
        range: weaponRange(this),
        noeffect: true,
      })),
      impale,
      offMidiHitPath(itemProperty("Impale: Pull", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "An Impale attack hits: on a failure the target is pulled up to 20 feet toward you",
        save: { ability: ["str"], dc: "17" },
        range: weaponRange(this),
        noeffect: true,
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment(
        "Storm Thrower Harpoon: Charged Throw",
        [weaponDamageBonus(this, "1d8[lightning]", [DDBEnricherData.ChangeHelper.RANGED_ATTACK_FILTER])],
        { description: "While you are attuned to it, ranged attacks with the trident deal an extra 1d8 Lightning damage on a hit." },
      ),
    ];
  }

}
