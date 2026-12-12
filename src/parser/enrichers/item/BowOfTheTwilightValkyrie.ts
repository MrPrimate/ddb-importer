import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch } from "../data/ActivityShapes";

/**
 * Bow of the Twilight Valkyrie (The Griffon's Saddlebag: Book Two), every bow and crossbow record:
 * once on each of your turns, an attack of the Attack action can channel energy at a -5 penalty to
 * the roll. Positive: an extra 2d6 radiant on a hit, and the next attack roll against the target by
 * a creature other than you before the start of your next turn has Advantage. Negative: an extra
 * 2d6 necrotic, and the target's next attack roll before the end of your next turn has
 * Disadvantage. Each is its own attack with the weapon's damage and an effect for the target.
 */
export default class BowOfTheTwilightValkyrie extends WeaponProperties {

  static POSITIVE = "Positive Energy Shot";

  static NEGATIVE = "Negative Energy Shot";

  static channel(name: string, damageType: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      noeffect: false,
      // channeling is the bow's magic, unlike its plain attack
      requireMagic: true,
      data: {
        attack: attackPatch({ bonus: "-5" }),
        damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: [damageType] })] }),
      } as Partial<I5eActivity>,
    }, {
      generateAttack: true,
      generateRange: false,
      generateTarget: false,
      activationOverride: actionActivation("Once on each of your turns, as part of the Attack action: a -5 penalty to the attack roll"),
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      BowOfTheTwilightValkyrie.channel(BowOfTheTwilightValkyrie.POSITIVE, "radiant"),
      BowOfTheTwilightValkyrie.channel(BowOfTheTwilightValkyrie.NEGATIVE, "necrotic"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Twilight Valkyrie: Positive Energy",
        activityMatch: BowOfTheTwilightValkyrie.POSITIVE,
        ac5eChanges: [helper.ac5eChange("usesCount=1; effectOriginTokenId !== tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          // no midi grant: midi has no attacker filter, so the archer's own attacks would take it
          description: "The next attack roll made against it by a creature other than the archer has Advantage; without Automated Conditions 5e, roll it with Advantage by hand and remove this effect after that roll.",
        },
      },
      {
        name: "Twilight Valkyrie: Negative Energy",
        activityMatch: BowOfTheTwilightValkyrie.NEGATIVE,
        ac5eOnly: true,
        // AC5e removes the effect after that one roll
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.attack.disadvantage")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Its next attack roll has Disadvantage.",
        },
      },
      {
        name: "Twilight Valkyrie: Negative Energy",
        activityMatch: BowOfTheTwilightValkyrie.NEGATIVE,
        ac5eNever: true,
        changes: [helper.disadvantageAttackChange()],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Its next attack roll has Disadvantage; remove this effect after that roll.",
        },
      },
    ];
  }

}
