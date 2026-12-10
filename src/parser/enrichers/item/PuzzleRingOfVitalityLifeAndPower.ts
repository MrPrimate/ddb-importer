import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

const AURA = "the aura is a 30-foot Emanation lasting 1 minute; it ends early if you take off the ring or drop to 0 Hit Points";

/**
 * Puzzle Ring of Vitality, Life, and Power (The Griffon's Saddlebag: Book One): Lay On Hands reaches 10
 * feet (text). Three bands are solved in order with Study action Intelligence (Investigation) checks,
 * DC 5, 10 and 15 (First, Second and Third Band). The first starts a 1-minute 30-foot aura that heals
 * one creature 2d6 when created and at the start of each of your turns (Restoring Aura, in place of
 * DDB's touch heal); the second gives you and allies in it necrotic Resistance (Aura of Life); the
 * third Advantage on saves against spells and magical effects (Aura of Power). The aura's cooldown of a
 * day per band solved is tracked by hand.
 */
export default class PuzzleRingOfVitalityLifeAndPower extends DDBEnricherData {

  static FIRST = "Solve the First Band";

  static SECOND = "Solve the Second Band";

  static THIRD = "Solve the Third Band";

  override get activity(): IDDBActivityData {
    return {
      name: "Restoring Aura",
      activationType: "special",
      activationCondition: "When you create the aura and at the start of each of your turns while it persists: one creature in the aura",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const band = (name: string, dc: string, condition: string, effects: boolean) => {
      const check = itemCheck(name, { ability: "int", skill: "inv", dc, self: true, condition });
      if (effects) foundry.utils.setProperty(check, "overrides.noeffect", false);
      return check;
    };
    // "can't be used again until 1 day has passed for each band": a use restored by hand
    const first = band(PuzzleRingOfVitalityLifeAndPower.FIRST, "5", `Study action. On a success you radiate the aura: ${AURA}. Afterward the property can't be used again for 1 day per band solved: restore this use by hand then, or at once if the check fails`, false);
    foundry.utils.setProperty(first, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    foundry.utils.setProperty(first, "overrides.addActivityConsume", true);
    foundry.utils.setProperty(first, "overrides.noConsumeTargets", false);
    return [
      first,
      band(PuzzleRingOfVitalityLifeAndPower.SECOND, "10", "Study action, after the first band. On a success you and your allies in the aura have Resistance to Necrotic damage, your Hit Point maximums can't be reduced, and an ally starting its turn there at 0 Hit Points regains 1 Hit Point", true),
      band(PuzzleRingOfVitalityLifeAndPower.THIRD, "15", "Study action, after the second band. On a success you and your allies in the aura have Advantage on saves against spells and magical effects, and take no damage on a successful save for half. When the aura ends, roll 1d3: 1 or 2 cuts the wait by that many days; 3 lets you use it again at once", true),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Puzzle Ring: Aura of Life",
        activityMatch: PuzzleRingOfVitalityLifeAndPower.SECOND,
        changes: [helper.unsignedAddChange("necrotic", 20, "system.traits.dr.value")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "While in the aura: Resistance to Necrotic damage, and your Hit Point maximum can't be reduced. An ally starting its turn in the aura with 0 Hit Points regains 1 Hit Point. Apply to each creature in the aura and remove it when they leave.",
        },
      },
      {
        name: "Puzzle Ring: Aura of Power",
        activityMatch: PuzzleRingOfVitalityLifeAndPower.THIRD,
        midiChanges: [helper.customChange("1", 5, "flags.midi-qol.magicResistance.all")],
        ac5eChanges: [helper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "While in the aura: Advantage on saving throws against spells and other magical effects, and no damage on a successful save against one that deals half damage on a success. Apply to each creature in the aura and remove it when they leave.",
        },
      },
    ];
  }

  // the use is restored by hand, so a re-import keeps it spent
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
