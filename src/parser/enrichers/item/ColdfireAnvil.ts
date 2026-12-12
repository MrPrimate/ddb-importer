import DDBEnricherData from "../data/DDBEnricherData";
import { riders } from "../data/SelfEnchant";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, activityTemplate, instantDuration, selfRange, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Coldfire Anvil (The Griffon's Saddlebag: Book Two): a full workday at the anvil (half with smith's
 * tools proficiency) makes a nonmagical metal weapon a coldfire weapon for 7 days: magical, an extra
 * 1d6 cold on a hit (an enchantment). Rolling a 1 on an attack with it calls for a d20; on 9 or lower
 * it shatters for 2d6 cold to all creatures within 10 feet (a damage roll the enchantment adds to
 * the weapon as a rider). The anvil then waits 1d6 + 1 days, a wait dnd5e has no period for, so it
 * is by hand.
 */
export default class ColdfireAnvil extends DDBEnricherData {

  static FORGE = "Forge a Coldfire Weapon";
  static SHATTER_ID = "ddbColdfireShatr";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ColdfireAnvil.FORGE,
      activationType: "hour",
      activationValue: 8,
      activationCondition: "A full workday at the anvil, or half as long if you're proficient with smith's tools. The anvil can't do this again for 1d6 + 1 days (by hand)",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        restrictions: weaponRestrictions(),
        duration: activityDuration({ units: "day", value: "7" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shatter = itemProperty("Coldfire Shatter", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["cold"] })],
      condition: "When an attack roll with a coldfire weapon rolls a 1, roll a d20: on a 9 or lower the weapon shatters and is destroyed, a burst of icy air hitting all creatures within 10 feet of it",
      template: activityTemplate({ type: "radius", size: "10" }),
      range: selfRange(),
      noeffect: true,
      data: { duration: instantDuration() },
    });
    shatter.init = { ...shatter.init!, id: ColdfireAnvil.SHATTER_ID };
    return [shatter];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: "Coldfire Weapon",
        activityMatch: ColdfireAnvil.FORGE,
        changes: [
          helper.overrideChange("{} (Coldfire)", 20, "name"),
          helper.addChange("mgc", 20, "system.properties"),
          helper.unsignedAddChange(JSON.stringify({ number: 1, denomination: 6, bonus: "", types: ["cold"] }), 20, "activities[attack].damage.parts"),
        ],
        data: {
          flags: {
            ddbimporter: riders({ activities: [ColdfireAnvil.SHATTER_ID] }),
          },
        },
        options: {
          description: "A coldfire weapon is magical and deals an extra 1d6 cold damage to any target it hits, but is fragile like ice: when you roll a 1 on an attack roll with it, roll a d20; on a 9 or lower it shatters and is destroyed, dealing 2d6 cold damage to all creatures within 10 feet of it.",
        },
      },
    ];
  }

}
