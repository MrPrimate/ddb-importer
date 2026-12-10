import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Poison Armor of Amphibios (The Griffon's Saddlebag: Book Two): one record per armor (leather,
 * padded, studded leather) and DDB's root. DDB's poison resistance; Advantage on saving throws against
 * poison (an AC5e opt-in, or a disabled effect without AC5e). 3 charges, all back at dawn (DDB's):
 * when a creature within 5 feet hits you with a melee attack, your reaction and a charge spray it
 * with poison, a DC 15 Constitution save or 2d6 poison and poisoned until the end of its next turn;
 * half damage and not poisoned on a success (Toxic Spray, DDB's save with its half damage restored).
 */
export default class PoisonArmorOfAmphibios extends DDBEnricherData {

  static SPRAY = "Toxic Spray";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PoisonArmorOfAmphibios.SPRAY,
      activationType: "reaction",
      activationCondition: "A creature within 5 feet of you hits you with a melee attack while you wear the armor",
      overrideActivation: true,
      data: {
        damage: { onSave: "half" },
        range: { value: null, units: "spec", special: "The attacker within 5 feet", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "1", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          prompt: true,
        },
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Poison Armor of Amphibios: Poison Saves";
    const description = "Advantage on saving throws against poison.";
    return [
      {
        name: "Poison Armor of Amphibios: Poisoned",
        activityMatch: PoisonArmorOfAmphibios.SPRAY,
        statuses: ["Poisoned"],
        options: { transfer: false, expiry: "targetEnd", description: "Poisoned until the end of its next turn." },
      },
      ...optinSaveAdvantage(name, "Saving throw against poison", description),
    ];
  }

}
