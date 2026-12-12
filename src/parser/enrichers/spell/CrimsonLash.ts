import DDBEnricherData from "../data/DDBEnricherData";
import { HIT_DIE_SIZES, hitDieCastActivities } from "./_HitDiceSpell";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, descriptionPatch, rangePatch } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * Grim Hollow blood magic: one Hit Point Die is spent with the slot to form the lash, one cast per
 * die size, and the lash's damage die is the die spent, so there is a slot-free Lash Attack per die
 * size. The lash is a Finesse weapon that can use the spellcasting modifier instead of Strength or
 * Dexterity, so its attack and damage use the highest of the three. Each hit lowers
 * the Hit Point maximum by the damage taken (Hit Point Maximum Reduction, entered by hand). The
 * extra attacks of higher slots are left to the table.
 */
export default class CrimsonLash extends DDBEnricherData {

  /** the attack adds what Strength or Dexterity has over the spell's ability, so it rolls the highest */
  static LASH_ATTACK = "max(0, @abilities.str.mod - @mod, @abilities.dex.mod - @mod)";

  /** `@mod` is the spell's own casting ability here, so a multiclass caster uses the right one */
  static LASH_DAMAGE = "max(@mod, @abilities.str.mod, @abilities.dex.mod)";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 1, target: SELF_TARGET }),
      ...HIT_DIE_SIZES.map((die, index) => slotFreeActivity({
        name: `Lash Attack (d${die})`,
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("Part of the Attack action, while the spell lasts"),
        target: TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "10", override: true }),
          generateAttack: true,
          attackData: { ability: "spellcasting", bonus: CrimsonLash.LASH_ATTACK, type: "melee", classification: "weapon" },
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: die, bonus: CrimsonLash.LASH_DAMAGE, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { data: { sort: 10 + index } },
      })),
      slotFreeActivity({
        name: "Hit Point Maximum Reduction",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature takes damage from the lash",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", type: "maximum", scalingMode: "none", scalingNumber: null })],
        },
        overrides: {
          data: {
            sort: 20,
            description: descriptionPatch({ chatFlavor: "Enter the lash damage the creature took as a situational bonus; its Hit Point maximum drops by that much." }),
          },
        },
      }),
    ];
  }

}
