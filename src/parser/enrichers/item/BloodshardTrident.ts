import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, weaponDamageBonus } from "./_ItemActivities";
import { consumptionPatch, durationPatch, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Bloodshard Trident (The Griffon's Saddlebag: Book Two): while holding it, a bonus action
 * sacrifices hit points as necrotic damage that can't be reduced or prevented (5 per shard, scaled
 * from 1 to 3 shards), making floating obsidian shards for 1 minute, at most 3 at a time. Each shard
 * adds 1d4 piercing to the trident's hits, and with one or more it returns after being thrown. The
 * shards are a self enchantment whose profiles are the shard counts; DDB's "Restriction:" attack
 * gave a single 1d4 to every hit.
 */
export default class BloodshardTrident extends WeaponProperties {

  static OFFERING = "Blood Offering";

  static SHARDS = "Floating Shards";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BloodshardTrident.OFFERING, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "5", scalingMode: "whole", scalingFormula: "5", types: ["necrotic"] })],
        activationType: "bonus",
        condition: "While holding the trident: sacrifice 5 hit points per shard (up to 3 shards at a time); this damage can't be reduced or prevented. Then set the shards",
        selfTarget: true,
        noeffect: true,
        data: { consumption: consumptionPatch({ targets: [], scaling: "3" }) } as Partial<I5eActivity>,
      }),
      itemActivity(BloodshardTrident.SHARDS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "After a Blood Offering: choose how many shards float alongside the prongs (at most 3)",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "minute", value: "1" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      // the sacrifice can't be reduced or prevented
      ...DDBEnricherData.ignoreDamageReductionEffect("Bloodshard Trident: Blood Offering", "necrotic", {
        conditions: this.selfActivityFilter(BloodshardTrident.OFFERING),
      }),
      ...[1, 2, 3].map((shards): IDDBEffectHint => ({
        type: "enchant",
        name: `Bloodshard Trident: ${shards} Shard${shards > 1 ? "s" : ""}`,
        activityMatch: BloodshardTrident.SHARDS,
        changes: [
          weaponDamageBonus(this, `${shards}d4[piercing]`),
          // choosing another count replaces this one; choosing it again ends the shards
          helper.overrideChange("Change or End Shards", 20, "activities[enchant].name"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          expiry: null,
          description: `${shards} obsidian shard${shards > 1 ? "s float" : " floats"} alongside the prongs: the trident deals an extra ${shards}d4 piercing damage to any target it hits, and flies back to your hand after you throw it.`,
        },
      })),
    ];
  }

}
