import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch, descriptionPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB put the loser's damage on the Wisdom save, which only decides whether an unwilling creature is
 * compelled to play. The failed save applies a marker for the hour; the 6d6 psychic goes to whoever
 * loses the game (both players if it is undecided when the spell ends) through the slot-free Loser's
 * Damage. Higher wagers (up to 12d6) are typed into the roll.
 */
export default class GameOfFate extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Compel",
      data: {
        sort: 1,
        damage: damagePatch({ parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Loser's Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The game ends, or the spell ends with no winner (both players take it)",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The loser of the game",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "psychic", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: {
          data: {
            sort: 2,
            description: descriptionPatch({ chatFlavor: "A higher wager raises the damage, up to 12d6." }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Game of Fate: Playing",
        activityMatch: "Compel",
        options: {
          description: "Compelled to play the game. Harming the other player, or an ally of theirs doing so, forfeits the game. The loser takes the wagered psychic damage.",
        },
      },
    ];
  }

}
