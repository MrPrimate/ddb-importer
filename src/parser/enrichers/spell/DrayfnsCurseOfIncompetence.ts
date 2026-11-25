import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed save stops the target adding its proficiency bonus to checks, attacks and saves. dnd5e
 * has no key that removes it from only those rolls (zeroing the bonus would also lower the
 * target's own save DCs), so the effect is a tracker, with the end-of-turn save as a slot-free
 * activity. The longer durations of 5th to 7th-level slots are left to the caster.
 */
export default class DrayfnsCurseOfIncompetence extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Repeat Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: { type: "special", value: 1, condition: "At the end of each of the target's turns; a success ends the effect" },
          saveOverride: { ability: ["int"], dc: { calculation: "spellcasting", formula: "" } },
          generateTarget: true,
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Drayfn's Curse of Incompetence",
        activityMatch: "Cast",
        options: {
          description: "You can't add your proficiency bonus to ability checks, attack rolls or saving throws. At the end of each of your turns, repeat the Intelligence saving throw, ending the effect on a success.",
        },
      },
    ];
  }

}
