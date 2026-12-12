import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRange, damagePatch, instantDuration, limitedUses, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Candlecap (Obojima: Tales from the Tall Grass): for 1 hour your flaming locks shed bright light in a
 * 20-foot radius and dim light 20 feet beyond; once on each of your turns an Unarmed Strike with your
 * head deals an extra 1d4 Fire damage, and an action makes the flame burst for 2d4 Fire damage to
 * every other creature within 5 feet, ending the potion. Drinking is a self-enchantment (see
 * _ActiveConsumable) whose rider effect carries the light and whose riders are Flaming Headbutt and
 * Flare Up, in place of the parse's one damage roll adding both.
 */
export default class Candlecap extends DDBEnricherData {

  static HEADBUTT = "Flaming Headbutt";

  static FLARE = "Flare Up";

  static EFFECT_ID = utils.namedIDStub("Candlecap", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Candlecap.HEADBUTT, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "Once on each of your turns, when you hit with an Unarmed Strike made with your head while the flames last",
        targetType: "creature",
        targetCount: "1",
        data: {
          damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["fire"] })] }),
          range: activityRange({ units: "spec", value: "", special: "The creature hit" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
      itemActivity(Candlecap.FLARE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "action",
        activationCondition: "While the flames last: they burst outward, and the potion ends (use End Candlecap)",
        noTemplate: false,
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          // one burst per drink: each drink adds a fresh copy of this rider
          uses: limitedUses({ max: "1" }),
          damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["fire"] })] }),
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "Each other creature within 5 feet of you",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "5", units: "ft" }),
            override: true,
          }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Candlecap",
      endName: "End Candlecap",
      effectId: Candlecap.EFFECT_ID,
      description: "Flaming locks for 1 hour: bright light in a 20-foot radius and dim light for an additional 20 feet. Once on each of your turns an Unarmed Strike with your head deals an extra 1d4 Fire damage; an action bursts the flames for 2d4 Fire damage to each other creature within 5 feet, ending the potion.",
      activityRiders: [itemActivityId(Candlecap.HEADBUTT), itemActivityId(Candlecap.FLARE)],
      riderEffect: {
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "token.light.dim"),
        ],
      },
    });
  }

}
