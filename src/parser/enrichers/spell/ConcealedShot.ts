import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The touched Ranged weapon is enchanted for the minute: its shots fly invisible and silent, and a
 * hidden caster attacking a target 80 feet or more away keeps its location hidden. None of that has
 * a key, so the enchantment only marks the weapon and carries the text.
 */
export default class ConcealedShot extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enchant Weapon",
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "",
          count: "1",
          choice: false,
          special: "A Ranged weapon you touch",
          override: true,
        }),
        restrictions: {
          type: "weapon",
          allowMagical: true,
          categories: ["simpleR", "martialR"],
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Concealed Shot",
        activityMatch: "Enchant Weapon",
        magicalBonus: {
          makeMagical: false,
        },
        options: {
          durationSeconds: 60,
          description: "When you make a ranged attack with this weapon, the weapon or ammunition is invisible in flight and the weapon is silent, with any smoke or light suppressed. If you are hidden and the target is 80 feet or more away, the attack doesn't reveal your location.",
        },
      },
    ];
  }

}
