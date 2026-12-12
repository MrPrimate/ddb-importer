import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/** The extra Cold dice, the cantrip's tier read from the casting activity (`originReplacement`). */
const EXTRA_COLD = "(@scaling.increase)d6[cold]";

/** The weapon has a single base damage die. */
const ONE_DIE: IEffectChangeFilter = { k: "item.damage.base.number", o: "exact", v: 1 };

/**
 * As True Strike: the cast enchants the melee weapon for the one attack. It attacks and deals damage
 * with the spellcasting ability, can deal Cold instead of its own type, and adds Cold at character
 * levels 5, 11 and 17. Its damage die steps up once (two faces, clamped at d12; 2d6 instead of d12
 * is text), gated per change on the weapon having one damage die. A two-handed attack rolls the
 * versatile part: an empty versatile die follows the stepped base, an explicit one steps on its
 * own (gated on being set), and the extra Cold is added to its bonus, which does not follow the
 * base's. The enchantment has no timer (an expired one blocks the next use), so it is removed
 * after the attack.
 */
export default class FrigidBlade extends DDBEnricherData {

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
        name: "Frigid Blade",
        originReplacement: true,
        options: {
          description: "The weapon is encased in ice for one melee attack: it uses your spellcasting ability, its damage die increases by one step if it has only one (d12 can become 2d6), it can deal Cold damage instead of its normal type, and it deals extra Cold damage from level 5. Remove this enchantment after the attack.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Frigid Blade)", 20, "name"),
          {
            ...DDBEnricherData.ChangeHelper.clampedAddChange("2", "12", 20, "system.damage.base.denomination"),
            conditions: DDBEnricherData.ChangeHelper.conditions(ONE_DIE),
          },
          {
            ...DDBEnricherData.ChangeHelper.clampedAddChange("2", "12", 20, "system.damage.versatile.denomination"),
            conditions: DDBEnricherData.ChangeHelper.conditions({ o: "AND", v: [ONE_DIE, { k: "item.damage.versatile.denomination", o: "gte", v: 1 }] }),
          },
          DDBEnricherData.ChangeHelper.unsignedAddChange("cold", 20, "system.damage.base.types"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(EXTRA_COLD, 20, "system.damage.base.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(EXTRA_COLD, 20, "system.damage.versatile.bonus"),
          DDBEnricherData.ChangeHelper.overrideChange("spellcasting", 20, "activities[attack].attack.ability"),
        ],
      },
    ];
  }

}
