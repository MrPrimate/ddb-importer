import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Thalamus Thread (The Griffon's Saddlebag: Book Two), a bowstring making a strung weapon's ranged
 * attacks magical (by hand). Once per dawn (DDB's use), when a ranged attack with a bow or crossbow
 * strung with it hits, the command word deals an extra 1d8 psychic and the target makes a DC 15
 * Intelligence save or is stunned until the end of your next turn (Psychic Charge, DDB's save, the
 * damage whatever the save); constructs and undead succeed automatically.
 */
export default class ThalamusThread extends DDBEnricherData {

  static CHARGE = "Psychic Charge";

  override get activity(): IDDBActivityData {
    return {
      name: ThalamusThread.CHARGE,
      activationType: "special",
      activationCondition: "You hit a creature with a ranged attack using a bow or crossbow strung with the thread: speak its command word. The damage is taken whatever the save; a construct or undead succeeds automatically",
      data: {
        range: { value: null, units: "spec", special: "The creature hit", override: true },
        duration: instantDuration(),
        damage: { onSave: "full" },
        // midi: constructs and undead succeed automatically, so they take the damage but not the stun;
        // typeOrRace reads the creature type first, where raceOrType reads a species name
        effectConditionText: "![\"construct\", \"undead\"].includes(typeOrRace)",
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Thalamus Thread: Stunned",
      activityMatch: ThalamusThread.CHARGE,
      statuses: ["Stunned"],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "sourceEnd",
        description: "Stunned until the end of the archer's next turn.",
      },
    }];
  }

}
