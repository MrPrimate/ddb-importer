import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemActivity, itemActivityId, itemProperty } from "./_ItemActivities";
import { attackPatch, damagePatch, feetRange, instantDuration, permanentDuration, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Kraken Band (The Griffon's Saddlebag: Book Two): while attuned, the arm wearing it can lash out
 * as a tentacle. When you take the Attack action, your bonus action can make an unarmed strike with
 * it at a reach of 15 feet, dealing an extra 1d6 acid on a hit: Tentacle Lash, an attack rider the
 * band's enchantment adds to your Unarmed Strike, so it keeps the strike's own attack bonus and
 * damage. A grapple on your turn as part of the Attack action can target a creature within 15 feet
 * that you can see; on a success it takes 1d6 acid and is pulled up to 10 feet toward you (Tentacle
 * Grapple). DDB's damage activity is replaced.
 */
export default class KrakenBand extends DDBEnricherData {

  static ARM = "Tentacle Arm";

  static LASH = "Tentacle Lash";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: KrakenBand.ARM,
      activationType: "special",
      activationCondition: "Enchant your Unarmed Strike while attuned to the band: it gains the Tentacle Lash attack. Remove the enchantment from the Unarmed Strike if your attunement ends",
      overrideActivation: true,
      noConsumeTargets: true,
      // DDB's damage activity aims a 15-foot radius at a creature
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: permanentDuration(),
        restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(KrakenBand.LASH, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "bonus",
        activationCondition: "When you take the Attack action: an unarmed strike with the tentacle, reach 15 feet",
        data: {
          attack: attackPatch({ ability: "", type: "melee", classification: "unarmed" }),
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["acid"] })] }),
          range: feetRange("15"),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateRange: false,
      }),
      itemProperty("Tentacle Grapple", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "After you grapple a creature with the tentacle as part of the Attack action on your turn (a creature you can see within 15 feet): it takes the damage and is pulled up to 10 feet toward you in a straight line",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["acid"] })],
        range: feetRange("15"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Kraken Band: Tentacle Reach",
        options: {
          transfer: true,
          description: "Tentacle Lash has a reach of 15 feet.",
        },
        // only AC5e's melee out-of-range check reads a reach (dnd5e has none)
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`reach=15; activity.name === '${KrakenBand.LASH}'`, 20, "flags.automated-conditions-5e.range"),
        ],
      },
      {
        type: "enchant",
        name: "Kraken Band",
        activityMatch: KrakenBand.ARM,
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Your arm can lash out as a tentacle: when you take the Attack action, you can use a bonus action to make an unarmed strike with a reach of 15 feet that deals an extra 1d6 acid damage on a hit (Tentacle Lash).",
        },
        data: {
          flags: {
            ddbimporter: riders({ activities: [itemActivityId(KrakenBand.LASH)] }),
          },
        },
      },
    ];
  }

}
