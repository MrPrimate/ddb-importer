import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Jaguariba wiersemaniania Flower (Dr Dhrolin's Dictionary of Dinosaurs): a creature that eats the
 * flowers makes a DC 14 Constitution save, Stunned for 1d4 minutes on a failure or Frightened of all
 * other creatures for 1d4 minutes on a success, repeating the save when it takes damage. The root is
 * a day's ration, and offered to a herbivorous or omnivorous beast gives Advantage on the Animal
 * Handling check. DDB's parse stunned for a day.
 */
export default class JaguaribaWiersemanianiaFlower extends DDBEnricherData {

  static FLOWERS = "Eat the Flowers";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: JaguaribaWiersemanianiaFlower.FLOWERS,
      activationCondition: "The creature that eats the flowers saves; it repeats the save whenever it takes damage while affected, ending the effect on a success",
      overrideActivation: true,
      data: {
        duration: specialDuration("1d4 minutes"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Eat or Offer the Root", {
        activationType: "action",
        condition: "The root is one day's ration. Offered to a herbivorous or omnivorous beast during an Animal Handling check, it gives Advantage on that check",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const repeat = "It repeats the DC 14 Constitution save whenever it takes damage, ending the effect on a success.";
    return [
      {
        name: "Psychodysleptic: Stunned",
        activityMatch: JaguaribaWiersemanianiaFlower.FLOWERS,
        statuses: ["Stunned"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: `Stunned for 1d4 minutes (failed save). ${repeat}` },
      },
      {
        name: "Psychodysleptic: Frightened",
        activityMatch: JaguaribaWiersemanianiaFlower.FLOWERS,
        onSave: true,
        statuses: ["Frightened"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: `Frightened of all other creatures for 1d4 minutes (successful save; apply this or Stunned, not both). ${repeat}` },
      },
    ];
  }

}
