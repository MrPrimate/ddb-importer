import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, weaponRange } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Mawling Maul (Heliana's Guide to Monster Hunting: Part 1), every weapon record. Mimic Unleashed
 * (a Bonus Action) loosens the chains, a reminder effect until they tighten. While loose each hit
 * bites for 1d4 piercing (1d6 Rare), and ending your turn without a hit pours 1d4 (1d6) acid on you.
 * Rare's Bilious Blow: a 20 covers the target in bile, 1d4 acid at the start of each of its turns
 * (2d4 if the chains were loose). DDB's "Restriction:" attacks are rebuilt; its unsuffixed record
 * reads as Uncommon.
 */
export default class MawlingMaul extends WeaponProperties {

  static UNLEASH = "Mimic Unleashed";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const die = rarityValue(this.recordName, { uncommon: 4, rare: 6 });
    const result = [
      itemFeature(MawlingMaul.UNLEASH, {
        activationType: "bonus",
        condition: "Loosen the chains while holding the hammer. They tighten after a minute not held, or with another Bonus Action",
        effects: true,
      }),
      itemProperty("Mimic Bite", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: die, types: ["piercing"] })],
        condition: "Each hit with the hammer while the chains are loose",
        range: weaponRange(this),
        noeffect: true,
      }),
      itemProperty("Digestive Juices", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: die, types: ["acid"] })],
        condition: "You end your turn holding the hammer with the chains loose and didn't hit a creature with it that turn",
        selfTarget: true,
        noeffect: true,
      }),
    ];
    if (rarityAtLeast(this.recordName, "rare", "uncommon")) {
      const bile = "A creature covered in bile by a 20 on an attack roll with the hammer, at the start of each of its turns, until it or another creature scrapes or washes it off with an action";
      result.push(
        itemProperty("Bilious Blow", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["acid"] })],
          condition: bile,
          range: weaponRange(this),
          noeffect: true,
        }),
        itemProperty("Bilious Blow (Chains Loose)", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["acid"] })],
          condition: `${bile}; the chains were loose when the hammer hit`,
          range: weaponRange(this),
          noeffect: true,
        }),
      );
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: MawlingMaul.UNLEASH,
      activityMatch: MawlingMaul.UNLEASH,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "The chains are loose: hits with the hammer use Mimic Bite, and ending your turn without a hit uses Digestive Juices. Remove this effect when the chains tighten.",
      },
    }];
  }

}
