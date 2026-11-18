import DDBEnricherData from "../data/DDBEnricherData";
import FearsomeFlourisherBonusAttack from "./FearsomeFlourisherBonusAttack";
import _WeaponBonusAttack from "./_WeaponBonusAttack";

/**
 * Heliana's Fearsome Flourisher. DDB's two actions are enriched by name. This adds the d4 bonus
 * attack to every nunchaku the character owns, where it carries the weapon's finesse choice and
 * magic, and the Dexterity version of the feat's own bonus attack for a nunchaku the import cannot
 * see. The Dexterity attack lives here rather than on the Bonus Attack action because DDB's action
 * activities are numbered in order, and a second activity on that action would move Flourish
 * Enhancement's id.
 */
export default class FearsomeFlourisher extends DDBEnricherData {

  static OPTIONS: Parameters<typeof _WeaponBonusAttack.enchantActivity>[0] = {
    baseItems: ["nunchaku"],
    enchantId: "ddbFeFlEnchant01",
    effectId: "ddbFeFlEnchEff01",
    riderId: "ddbFeFlNunAtkR01",
    enchantName: "Fearsome Flourisher Nunchaku",
    riderName: "Fearsome Flourisher: Bonus Attack",
    activationType: "bonus",
    activationCondition: "You take the Attack action and attack with this nunchaku",
    damageType: "bludgeoning",
    description: "After you take the Attack action and attack with this nunchaku, you can make one additional melee attack with it as a bonus action, with a d4 damage die (the Fearsome Flourisher: Bonus Attack activity).",
  };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return _WeaponBonusAttack.enchantActivity(FearsomeFlourisher.OPTIONS);
  }

  // the description's Frightened would become a status effect linked to every activity, the
  // enchant included, so it is rebuilt below for Flourish Enhancement only
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        id: "ddbFeFlBonAtkDex",
        init: {
          name: "Bonus Attack (Dexterity)",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateRange: true,
          generateTarget: true,
          generateActivation: true,
        },
        overrides: {
          activationType: "bonus",
          activationCondition: FearsomeFlourisherBonusAttack.ACTIVATION_CONDITION,
          targetType: "creature",
          targetCount: 1,
          noeffect: true,
          data: FearsomeFlourisherBonusAttack.attackData("dex"),
        },
      },
      _WeaponBonusAttack.riderActivity(FearsomeFlourisher.OPTIONS),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      _WeaponBonusAttack.enchantEffect(FearsomeFlourisher.OPTIONS),
      {
        name: "Fearsome Flourish: Frightened",
        activityMatch: "Fearsome Flourisher: Flourish Enhancement",
        statuses: ["frightened"],
        options: {
          expiry: "sourceStart",
          description: "Frightened of the flourisher until the start of their next turn.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return _WeaponBonusAttack.transferFlags(FearsomeFlourisher.OPTIONS, this.ddbParser.isMuncher ?? false);
  }

}
