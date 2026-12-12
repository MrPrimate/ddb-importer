import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Bottled Abyss (The Griffon's Saddlebag: Book One): a creature that consumes the poison takes 4d6
 * psychic damage whatever its save, and on a failed DC 18 Constitution save is Blinded and can't
 * benefit from a Long Rest, plagued by nightmares. It repeats the save every 24 hours, the poison
 * lasting until a success or greater restoration, heal or wish (by hand).
 */
export default class BottledAbyss extends DDBEnricherData {

  static DRINK = "Consume";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BottledAbyss.DRINK,
      data: {
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Bottled Abyss: Nightmares",
      activityMatch: BottledAbyss.DRINK,
      statuses: ["Blinded"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Blinded and unable to benefit from a Long Rest, plagued by nightmares while asleep. The creature repeats the DC 18 Constitution saving throw every 24 hours, ending the poison on a success; greater restoration, heal or wish also cures it.",
      },
    }];
  }

}
