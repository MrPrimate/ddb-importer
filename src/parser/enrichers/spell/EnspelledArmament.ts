import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/**
 * The spell makes an energy replica of a chosen Simple or Martial weapon; Cast enchants a weapon the
 * caster holds to stand in for it. The caster is proficient with it, its damage is Force, and the
 * spellcasting modifier can replace Strength or Dexterity: the attack adds the difference when it is
 * higher, and the damage takes the higher modifier (a damage bonus naming `@mod` stops dnd5e adding
 * the weapon's own). The 1d4 extra Force damage per slot level above
 * 2nd is one enchantment per slot level. `@attributes.spell.mod` is the actor's spellcasting
 * modifier, not this spell's class (a weapon's roll data cannot see the spell), as Shillelagh does.
 * No ammunition, returning when thrown and the 8 hour duration at 5th level are text.
 */
export default class EnspelledArmament extends DDBEnricherData {

  static SPELL_MOD_ATTACK = "max(0, @attributes.spell.mod - @mod)";

  static SPELL_MOD_DAMAGE = "max(@mod, @attributes.spell.mod)";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const name = this.data.name;
    return [2, 3, 4, 5, 6, 7, 8, 9].map((level): IDDBEffectHint => {
      const extra = level - 2;
      return {
        type: "enchant",
        name: extra > 0 ? `${name} (+${extra}d4)` : name,
        options: {
          description: `You are proficient with this weapon, its damage is Force, and you can use your spellcasting ability modifier instead of Strength or Dexterity for its attack and damage rolls.${extra > 0 ? ` It deals an extra ${extra}d4 Force damage.` : ""} It needs no ammunition and returns to your hand after a thrown attack.`,
        },
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel: {
                min: level === 2 ? null : level,
                max: level === 9 ? null : level,
              },
            },
          },
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange(`{} [${name}]`, 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("1", 20, "system.proficient"),
          DDBEnricherData.ChangeHelper.overrideChange("force", 50, "system.damage.base.types"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(EnspelledArmament.SPELL_MOD_ATTACK, 50, "activities[attack].attack.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(EnspelledArmament.SPELL_MOD_DAMAGE, 50, "system.damage.base.bonus"),
          // a two-handed attack rolls the versatile damage instead, which needs the same type and modifier
          DDBEnricherData.ChangeHelper.overrideChange("force", 50, "system.damage.versatile.types"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(EnspelledArmament.SPELL_MOD_DAMAGE, 50, "system.damage.versatile.bonus"),
          ...(extra > 0
            ? [DDBEnricherData.ChangeHelper.unsignedAddChange(`[["${extra}d4[force]", "force"]]`, 20, "system.damage.parts")]
            : []),
        ],
      };
    });
  }

}
