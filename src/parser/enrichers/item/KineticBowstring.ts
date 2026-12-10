import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Kinetic Bowstring (The Griffon's Saddlebag: Book Two): strung on a nonmagical bow or crossbow
 * (an enchantment of that weapon), its attacks count as magical. The first ranged attack you make
 * with it on each of your turns has twice its normal range (text) and on a hit deals one extra die of
 * its damage: Kinetic Shot, a damage rider the enchantment adds to the weapon, which rolls one die of
 * the weapon's own size without a modifier. The restriction also admits other simple and martial
 * ranged weapons (slings, darts, nets): dnd5e cannot restrict an enchantment by base item.
 */
export default class KineticBowstring extends DDBEnricherData {

  static STRING = "String a Weapon";

  static SHOT = "Kinetic Shot";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: KineticBowstring.STRING,
      activationType: "special",
      activationCondition: "String a nonmagical bow or crossbow with the bowstring",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: { value: "", units: "spec", special: "Until the bowstring is removed", override: true },
        restrictions: { type: "weapon", categories: ["simpleR", "martialR"], allowMagical: false },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(KineticBowstring.SHOT, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: "You hit with the first ranged attack you make with the weapon on your turn (that attack also has twice the weapon's normal range): one extra die of the weapon's damage (roll it as a critical hit if the attack was one)",
        targetType: "creature",
        targetCount: "1",
        // part of the triggering attack's damage, so a critical hit doubles it too
        allowCritical: true,
        data: {
          // a damage activity has no includeBase: @item is the enchanted weapon the rider is copied onto
          damage: { parts: [DDBEnricherData.basicDamagePart({ customFormula: "1d@item.damage.base.denomination", types: ["piercing", "bludgeoning"] })] },
          duration: instantDuration(),
        },
      }, {
        rangeOverride: { override: true, value: null, units: "spec", special: "The creature hit" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Kinetic Bowstring",
        activityMatch: KineticBowstring.STRING,
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Kinetic Bowstring)", 20, "name"),
          DDBEnricherData.ChangeHelper.addChange("mgc", 20, "system.properties"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Strung with a kinetic bowstring: attacks with this weapon are magical. The first ranged attack you make with it on each of your turns has twice its normal range and, on a hit, deals one extra die of its damage (Kinetic Shot).",
        },
        data: {
          flags: {
            ddbimporter: riders({ activities: [itemActivityId(KineticBowstring.SHOT)] }),
          },
        },
      },
    ];
  }

}
