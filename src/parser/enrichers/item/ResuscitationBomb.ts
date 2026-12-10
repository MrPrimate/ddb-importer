import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Resuscitation Bomb (Grim Hollow Campaign Guide): one throw, a Magic action to a point up to 10
 * feet away releasing a 30 foot radius sphere of vapor. Creatures in it end the Incapacitated,
 * Stunned and Unconscious conditions, and dying creatures have Advantage on their next Death Saving
 * Throw (both by hand); each other creature makes a DC 15 Constitution save or is Poisoned for 1
 * minute (DDB's).
 */
export default class ResuscitationBomb extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw Vial",
      activationType: "action",
      activationCondition: "Creatures with the Incapacitated, Stunned, or Unconscious condition end it, and dying creatures have Advantage on their next Death Saving Throw; only the others make the save",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        range: feetRange("10"),
        target: {
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { contiguous: false, type: "sphere", size: "30", units: "ft", count: "1", width: "", height: "" },
          override: true,
          prompt: true,
        },
      } as Partial<I5eActivity>,
    };
  }

  // one of the stack per throw, kept at quantity 0 so the last throw's card stays usable
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
