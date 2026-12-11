import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, attackPatch, bonusActivation, rangePatch } from "../data/ActivityShapes";

/**
 * DDB built the cast as the blade's attack. The cast grows the fronds (a utility). Blade Attack is
 * the wielder's slot-free melee weapon attack, 1d12 slashing plus the ability modifier (finesse:
 * Dexterity here, Strength by hand). Bite is a slot-free bonus action heal of the blade's die plus
 * the caster's spellcasting modifier. Each bite shrinks the die by one size for both, adjusted by
 * hand.
 */
export default class VegetableBlade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Grow Fronds",
      removeDamageParts: true,
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Blade Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("While wielding the vegetable blade"),
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "5", override: true }),
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, bonus: "@mod", type: "slashing", scalingMode: "none", scalingNumber: null }),
          ],
        },
        // spell activities ignore attackOverride, so the attack block is set as data
        overrides: { data: { attack: attackPatch({ ability: "dex", type: "melee", classification: "weapon" }) } },
      }),
      slotFreeActivity({
        name: "Bite",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: bonusActivation("On a later turn; the blade's die shrinks one size"),
        build: {
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "5", override: true }),
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, bonus: "@mod", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
      }),
    ];
  }

}
