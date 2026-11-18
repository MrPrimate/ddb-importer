import DDBEnricherData from "../data/DDBEnricherData";
import _WeaponBonusAttack from "./_WeaponBonusAttack";

/**
 * Heliana's Blade Barrier. The Whirl action is enriched by name (the reminder effect and a
 * Strength and a Dexterity d4 attack for a twinblade the import cannot see). This adds the same
 * d4 attack to every twinblade the character owns, where it carries the weapon's finesse choice
 * and magic.
 */
export default class BladeBarrier extends DDBEnricherData {

  static OPTIONS: Parameters<typeof _WeaponBonusAttack.enchantActivity>[0] = {
    baseItems: ["twinblade"],
    enchantId: "ddbBladeBarEnch1",
    effectId: "ddbBladeBarEnEf1",
    riderId: "ddbBladeBarAtkR1",
    enchantName: "Blade Barrier Twinblade",
    riderName: "Blade Barrier: Whirl Attack",
    activationType: "special",
    activationCondition: "You use the Whirl special bonus action with this twinblade",
    damageType: "slashing",
    description: "When you use Whirl with this twinblade, you can make one additional melee attack with it with a d4 damage die (the Blade Barrier: Whirl Attack activity).",
  };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return _WeaponBonusAttack.enchantActivity(BladeBarrier.OPTIONS);
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [_WeaponBonusAttack.riderActivity(BladeBarrier.OPTIONS)];
  }

  override get effects(): IDDBEffectHint[] {
    return [_WeaponBonusAttack.enchantEffect(BladeBarrier.OPTIONS)];
  }

  override get override(): IDDBOverrideData {
    return _WeaponBonusAttack.transferFlags(BladeBarrier.OPTIONS, this.ddbParser.isMuncher ?? false);
  }

}
