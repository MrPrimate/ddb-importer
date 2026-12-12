import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Potion of Poison. The drink's damage lands in full whatever the roll, as the save only decides the
 * Poisoned condition. The 2014 potion also deals 3d6 poison at the start of each of the drinker's turns
 * while it lasts, 1d6 less after each successful repeat save, which no save activity can carry: that
 * roll is a damage activity of its own, as the official 2014 copy has, and the save keeps only the
 * drink's 3d6. Drinking spends the potion's own quantity rather than its use, so the emptied potion
 * stays at quantity 0 with that roll instead of being deleted with it.
 */
export default class PotionOfPoison extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "full",
          parts: this.is2014 ? [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "poison" })] : undefined,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    return this.is2014 ? { spendOwnQuantity: true, trackingEffect: false } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.is2014) return [];
    const part = DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "poison" });
    return [
      itemActivity("Poison Each Turn", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "Start of each of your turns while Poisoned by the potion; roll 1d6 fewer for each successful repeat save, ending at 0",
        data: {
          damage: damagePatch({ includeBase: false, critical: false, parts: [part] }),
        },
      }, {
        generateDamage: true,
        damageParts: [part],
      }),
    ];
  }

}
