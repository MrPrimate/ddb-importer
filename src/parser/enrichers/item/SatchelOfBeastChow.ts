import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { touchRange } from "../data/ActivityShapes";

/**
 * Satchel of Beast Chow (The Griffon's Saddlebag: Book Two): 2d4 + 2 servings when found (at their
 * maximum, 10, with nothing restoring them). A beast or monstrosity of challenge rating 2 or lower and
 * Intelligence 3 or lower that eats a serving from your hand makes a DC 15 Wisdom save or is charmed
 * by you for 1 hour, ending early if you or your companions damage it (by hand: other damage doesn't
 * end it). DDB's charm status effect is replaced with one carrying the rider text.
 */
export default class SatchelOfBeastChow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "A beast or monstrosity of challenge rating 2 or lower with an Intelligence of 3 or lower eats a serving from your hand or a similar outstretched vessel",
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: touchRange(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Satchel of Beast Chow: Charmed",
        statuses: ["Charmed"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Charmed by the feeder for 1 hour, regarding them and their companions as friends; the feeder has Advantage on Wisdom (Animal Handling) and Charisma checks to interact with it. It ends early if the creature takes any damage from the feeder or their companions. If it lasts the full hour, the creature stays nonhostile until threatened.",
        },
      },
    ];
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
