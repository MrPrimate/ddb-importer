import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityDuration, permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Gloves of the Great Badger (The Griffon's Saddlebag: Book Two): while worn, your unarmed strikes
 * deal 1d4 + your modifier slashing damage instead of bludgeoning (an enchantment of your Unarmed
 * Strike, applied on a character import; a monk's import keeps its Martial Arts damage and only
 * turns it slashing), and you have a 5-foot burrowing speed (DDB's). Once per
 * dawn, a bonus action invokes the giant badger for 1 minute: a second enchantment of the Unarmed
 * Strike gives +1 to its attack and damage rolls and a critical hit on 19 or 20, and its rider
 * doubles your burrowing speed (and lets you burrow through nonmagical, unworked stone).
 */
export default class GlovesOfTheGreatBadger extends DDBEnricherData {

  static CLAWS = "Badger Claws";
  static CLAWS_ACTIVITY_ID = utils.namedIDStub(GlovesOfTheGreatBadger.CLAWS, { prefix: "ddbItem" });
  static CLAWS_EFFECT_ID = utils.namedIDStub(GlovesOfTheGreatBadger.CLAWS, { prefix: "ench", postfix: "ef" });
  static MIGHT = "Might of the Giant Badger";
  static BURROW_ID = utils.namedIDStub("Giant Badger Burrow", { prefix: "ddb" });

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GlovesOfTheGreatBadger.CLAWS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Unarmed Strike while you wear the gloves",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
        },
      }),
      itemActivity(GlovesOfTheGreatBadger.MIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Enchant your Unarmed Strike: invoke the might of a giant badger",
        addItemConsume: true,
        noConsumeTargets: false,
        data: {
          duration: activityDuration({ units: "minute", value: "1" }),
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
        },
      }),
    ];
  }

  /**
   * A monk's Unarmed Strike already carries the Martial Arts die in its base damage (written by the
   * importer, not an enchantment), so on a monk's import the claws only change the damage type.
   * The munch reads the mule character, so it always takes the claw die.
   */
  get keepsMartialArtsDie(): boolean {
    return !this.ddbParser?.isMuncher && this.hasClassFeature({ featureName: "Martial Arts", className: "Monk" });
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const die = this.keepsMartialArtsDie
      ? []
      : [
        helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
        helper.overrideChange("1d4 + @mod", 30, "system.damage.base.custom.formula"),
      ];
    return [
      {
        type: "enchant",
        name: GlovesOfTheGreatBadger.CLAWS,
        activityMatch: GlovesOfTheGreatBadger.CLAWS,
        // dnd5e adds @mod to a weapon's base damage only when the formula lacks it; the types swap
        // bludgeoning for slashing, keeping others (a 2024 monk's Empowered Strikes force)
        changes: [
          helper.overrideChange("{} (Badger Claws)", 30, "name"),
          ...die,
          helper.addChange("slashing", 30, "system.damage.base.types"),
          helper.addChange("-bludgeoning", 31, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "While you wear the Gloves of the Great Badger, your unarmed strikes deal slashing damage equal to 1d4 + your Strength modifier, instead of bludgeoning damage. A monk keeps their Martial Arts die: remove the die change from this enchantment if it replaced a larger one.",
        },
        data: { _id: GlovesOfTheGreatBadger.CLAWS_EFFECT_ID },
      },
      {
        type: "enchant",
        name: GlovesOfTheGreatBadger.MIGHT,
        activityMatch: GlovesOfTheGreatBadger.MIGHT,
        magicalBonus: { bonus: "1", mode: "add", makeMagical: true },
        // dnd5e 6 reads the critical threshold from each attack activity, not the weapon
        changes: [helper.overrideChange("19", 20, "activities[attack].attack.critical.threshold")],
        options: {
          durationSeconds: 60,
          expiry: null,
          description: "+1 bonus to attack and damage rolls with unarmed strikes made with the gloves, which score a critical hit on a roll of 19 or 20.",
        },
        data: {
          flags: {
            ddbimporter: {
              effectRiders: [GlovesOfTheGreatBadger.BURROW_ID],
            },
          },
        },
      },
      {
        name: "Might of the Giant Badger: Burrowing",
        // after the gloves' own 5-foot upgrade (priority 5)
        changes: [helper.multiplyChange(2, 30, "system.attributes.movement.speeds.burrow")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Your burrowing speed is doubled, and you can burrow through nonmagical, unworked stone.",
        },
        data: { _id: GlovesOfTheGreatBadger.BURROW_ID },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const transfer: IDDBImporterTransferEnchantmentFlags = {
      targetItemMatches: [
        { field: "type", value: "weapon" },
        // the character's Unarmed Strike, not every natural weapon (a bite or claws)
        { field: "system.identifier", value: "unarmed-strike" },
      ],
      effectId: GlovesOfTheGreatBadger.CLAWS_EFFECT_ID,
      activityId: GlovesOfTheGreatBadger.CLAWS_ACTIVITY_ID,
    };
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      data: {
        flags: {
          ddbimporter: this.ddbParser.isMuncher ? {} : { transferEnchantment: transfer },
        },
      },
    };
  }

}
