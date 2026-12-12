import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activitySave, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Elixir of Elemental Spittle (Grim Hollow Campaign Guide): drinking is a self-enchantment lasting 1
 * minute (see _ActiveConsumable) whose riders are Spit, a Bonus Action DC 12 Dexterity save against
 * 2d6 damage of the troll's element for a creature within 5 feet, and Backfire, the 6d6 you take
 * when the target rolls a natural 20, which also ends the elixir. The element follows the troll
 * whose spittle was used, so both offer the elemental damage types to pick from.
 */
export default class ElixirOfElementalSpittle extends DDBEnricherData {

  static SPIT = "Spit";

  static BACKFIRE = "Backfire";

  static EFFECT_ID = "ddbSpittleEffect";

  static TYPES = ["acid", "cold", "fire", "lightning", "poison", "thunder"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "1", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(ElixirOfElementalSpittle.SPIT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "bonus",
        activationCondition: "While the elixir is active: spit energy of the troll's element at a creature within 5 feet",
        rangeType: "ft",
        rangeValue: 5,
        overrideRange: true,
        targetType: "creature",
        targetCount: "1",
        overrideTarget: true,
        data: {
          save: activitySave({ ability: ["dex"], dc: "12" }),
          damage: damagePatch({
            onSave: "none",
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ElixirOfElementalSpittle.TYPES })],
          }),
          duration: instantDuration(),
        },
      }),
      itemActivity(ElixirOfElementalSpittle.BACKFIRE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "The target of your Spit rolls a natural 20 on its save: the elixir explodes inside you and its duration ends",
        data: {
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, types: ElixirOfElementalSpittle.TYPES })],
          }),
          duration: instantDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Elixir of Elemental Spittle",
      endName: "End Elemental Spittle",
      effectId: ElixirOfElementalSpittle.EFFECT_ID,
      description: "For 1 minute you can take a Bonus Action to spit energy at a creature within 5 feet of you (DC 12 Dexterity save or 2d6 damage of the troll's element). If the target rolls a natural 20, you take 6d6 damage of that type and the elixir ends.",
      activityRiders: [itemActivityId(ElixirOfElementalSpittle.SPIT), itemActivityId(ElixirOfElementalSpittle.BACKFIRE)],
    });
  }

}
