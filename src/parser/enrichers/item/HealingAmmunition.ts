import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Healing Ammunition (The Griffon's Saddlebag: Book One): an attack with it deals no damage; hitting a
 * creature other than yourself heals it 2d4 + your Dexterity and Wisdom modifiers, minimum +1 (Healing
 * Shot, in place of DDB's utility), with Advantage on the attack against an ally. The ammunition is
 * destroyed when it hits.
 */
export default class HealingAmmunition extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Healing Shot",
      activationType: "special",
      activationCondition: "You hit a creature other than yourself with the ammunition, which deals no damage and is destroyed. You have Advantage on the attack roll if the target is an ally. Ignore the attack's damage roll (a magic weapon's bonus, and a firearm's damage, still roll)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "The creature hit", override: true },
        healing: DDBEnricherData.basicDamagePart({
          number: 2,
          denomination: 4,
          bonus: "max(1, @abilities.dex.mod + @abilities.wis.mod)",
          type: "healing",
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  // a creature hit takes no damage: the piece replaces the firing weapon's damage with 0 (dnd5e
  // still adds a magic weapon's bonus), as Climber's Ammunition does
  override get override(): IDDBOverrideData {
    if (this.data.type !== "consumable") return {};
    return {
      data: {
        system: {
          damage: {
            base: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["piercing"] }),
            replace: true,
          },
        },
      },
    };
  }

}
