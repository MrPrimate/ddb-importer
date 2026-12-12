import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRange, damagePatch, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Static Shock (Obojima: Tales from the Tall Grass): within the next 24 hours, right after a creature
 * touches you or hits you with a melee attack made with a metal weapon, your Reaction sends 1d10
 * Lightning damage back at it, which ends the potion. Drinking is a self-enchantment (see
 * _ActiveConsumable) whose rider is the shock, with one use per drink (the parse rolled the damage
 * when drinking). Enhanced Static Shock deals 3d10.
 */
export default class StaticShock extends DDBEnricherData {

  static SHOCK = "Static Discharge";

  static POTION = { name: "Static Shock", number: 1 };

  get potion(): { name: string; number: number } {
    return (this.constructor as typeof StaticShock).POTION;
  }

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
      duration: { value: "24", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = "Immediately after a creature touches you or hits you with a melee attack made with a metal weapon; the potion then ends (use End Static Shock)";
    return [
      itemActivity(StaticShock.SHOCK, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "reaction",
        activationCondition: condition,
        targetType: "creature",
        targetCount: "1",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1" }),
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: this.potion.number, denomination: 10, types: ["lightning"] })],
          }),
          range: activityRange({ units: "spec", value: "", special: "The triggering creature" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: this.potion.name,
      endName: "End Static Shock",
      effectId: utils.namedIDStub(this.potion.name, { prefix: "eff" }),
      description: `Within 24 hours, immediately after a creature touches you or hits you with a melee attack made with a metal weapon, you can use your Reaction to deal ${this.potion.number}d10 Lightning damage to it, which ends the potion.`,
      activityRiders: [itemActivityId(StaticShock.SHOCK)],
    });
  }

}
