import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A willing creature ignores Exhaustion and the Poisoned condition and can't be Incapacitated,
 * Stunned, Paralyzed or Unconscious: condition immunities. The Exhaustion immunity only stops new
 * levels, so the description says to suspend existing ones by hand. Damage that would drop it to 0 Hit Points
 * makes it roll a death saving throw instead, and the Exhaustion or unconsciousness when the spell
 * ends follow from those rolls, so they are left to the table (DDB applied both at the cast). The
 * longer durations of higher slots are text.
 */
export default class Endure extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Endure: Unyielding",
        options: {
          description: "You need neither food nor water, ignore the effects of Exhaustion (suspend any levels you already have by hand) and the Poisoned condition, and can't be Incapacitated, Stunned, Paralyzed or knocked Unconscious. Each time damage would reduce you to 0 Hit Points you make a death saving throw instead; after 3 failures you die. When the spell ends you gain a level of Exhaustion for each death saving throw you failed, and if you are still alive you fall Unconscious for as long as the spell lasted.",
        },
        changes: ["exhaustion", "poisoned", "incapacitated", "stunned", "paralyzed", "unconscious"].map((condition) =>
          DDBEnricherData.ChangeHelper.conditionImmunityChange(condition),
        ),
      },
    ];
  }

}
