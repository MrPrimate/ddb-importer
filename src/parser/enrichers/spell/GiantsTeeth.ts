import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/** The crushing damage, stepping with the slot as described below. */
const CRUSH_DAMAGE = "(2 + floor((@item.level - 3) / 2) + floor(@item.level / 7))d(10 - 2 * floor(@item.level / 7))";

/**
 * The teeth grapple the target with no save (escape DC the spell save DC); DDB rolled the damage
 * at the cast. The slot-free Crushing Teeth is the damage at the start of each of its turns while
 * Grappled: 2d10 at 3rd-4th, 3d10 at 5th-6th, 5d8 at 7th-8th and 6d8 at 9th, one formula whose 7th
 * level step adds a die and lowers the faces. The spell ends if the target escapes.
 */
export default class GiantsTeeth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Crushing Teeth",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the target's turns while it is Grappled by the teeth",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: CRUSH_DAMAGE, type: "bludgeoning", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Giant's Teeth: Grappled",
        activityMatch: "Cast",
        statuses: ["Grappled"],
        options: {
          expiry: null,
          description: "Enormous teeth hold you Grappled (escape DC equals the caster's spell save DC) and crush you at the start of each of your turns. If you escape, the spell ends.",
        },
      },
    ];
  }

}
