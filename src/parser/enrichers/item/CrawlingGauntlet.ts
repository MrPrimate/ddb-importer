import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Crawling Gauntlet (Exploring Eberron): Talons is an enchantment of your Unarmed Strike, slashing
 * damage of 1d6 + your Strength modifier instead of the strike's normal damage. DDB's mage hand cast
 * and its description-only utility stand.
 */
export default class CrawlingGauntlet extends DDBEnricherData {

  static TALONS = "Talons";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(CrawlingGauntlet.TALONS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Enchant your Unarmed Strike while attuned to the gauntlet",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      type: "enchant",
      name: CrawlingGauntlet.TALONS,
      activityMatch: CrawlingGauntlet.TALONS,
      // dnd5e appends @mod to a weapon's base damage unless the formula already holds it; the text
      // names Strength, which a Monk's unarmed strike would otherwise swap for Dexterity
      changes: [
        helper.overrideChange("{} (Talons)", 30, "name"),
        helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
        helper.overrideChange("1d6 + @mod", 30, "system.damage.base.custom.formula"),
        helper.overrideChange("str", 30, "activities[attack].attack.ability"),
        helper.addChange("slashing", 30, "system.damage.base.types"),
        helper.addChange("-bludgeoning", 31, "system.damage.base.types"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: "The gauntlet's talons: your Unarmed Strike can deal 1d6 + your Strength modifier slashing damage instead of its normal damage.",
      },
      data: { _id: utils.namedIDStub(CrawlingGauntlet.TALONS, { prefix: "ench", postfix: "ef" }) },
    }];
  }

}
