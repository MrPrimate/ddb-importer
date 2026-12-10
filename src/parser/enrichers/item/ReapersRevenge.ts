import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Reaper's Revenge (The Crooked Moon Part One): drinking grants 3d8 Temporary Hit Points, then for
 * a minute a Reaction regains 1d8 Hit Points when an enemy dies within 30 feet. With Heightened
 * Potency, hits on Bloodied creatures deal an extra 1d8 Necrotic for the minute. DDB parsed a 1d8
 * Necrotic damage roll as the drink.
 */
export default class ReapersRevenge extends CrookedMoonPotion {

  get drinkDuration(): { value: string; units: string } {
    return { value: "1", units: "minute" };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    const drink = super.activity;
    return {
      ...drink,
      data: {
        ...drink.data,
        healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["temphp"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemHeal("Reaper's Vigor", DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["healing"] }), {
        activationType: "reaction",
        condition: "Within 1 minute of drinking, one of your enemies dies within 30 feet of you",
        selfTarget: true,
        data: instant,
      }),
      itemProperty("Heightened Potency: Reaping Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["necrotic"] })],
        condition: "Heightened Potency only: within 1 minute of drinking, you hit a Bloodied creature with an attack roll and deal damage to it",
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: instant,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reaper's Revenge",
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "When one of your enemies dies within 30 feet of you, you can take a Reaction to regain 1d8 Hit Points. Heightened Potency: your hits on Bloodied creatures deal an extra 1d8 Necrotic damage.",
        },
      },
    ];
  }

}
