import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/** The extra Fire dice, the cantrip's tier read from the casting activity (`originReplacement`). */
const EXTRA_FIRE = "(@scaling.increase)d6[fire]";

/**
 * As True Strike: the cast enchants the melee weapon for the one attack. It attacks and deals damage
 * with the spellcasting ability, can deal Fire instead of its own type, and adds Fire at the
 * cantrip's tiers on base and versatile damage, the tier resolved from the casting activity's
 * `@scaling.increase`, so NPC and innate casters scale as dnd5e's cantrips do. The dice that roll
 * their highest exploding (up to the spellcasting modifier) is text, and the enchantment has no
 * timer (an expired one blocks the next use), so it is removed after the attack.
 */
export default class BurningBlade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enchant Weapon",
      removeDamageParts: true,
      data: {
        restrictions: weaponRestrictions({ categories: ["simpleM", "martialM"], allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Burning Blade",
        originReplacement: true,
        options: {
          description: "The weapon is encased in flames for one melee attack: it uses your spellcasting ability, can deal Fire damage instead of its normal type, and deals extra Fire damage from level 5. Remove this enchantment after the attack. A damage die that rolls its highest number is rolled again and added (up to your spellcasting modifier in extra dice).",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Burning Blade)", 20, "name"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("fire", 20, "system.damage.base.types"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(EXTRA_FIRE, 20, "system.damage.base.bonus"),
          // a two-handed attack rolls the versatile part, which takes the base types and die but not the bonus
          DDBEnricherData.ChangeHelper.unsignedAddChange(EXTRA_FIRE, 20, "system.damage.versatile.bonus"),
          DDBEnricherData.ChangeHelper.overrideChange("spellcasting", 20, "activities[attack].attack.ability"),
        ],
      },
    ];
  }

}
