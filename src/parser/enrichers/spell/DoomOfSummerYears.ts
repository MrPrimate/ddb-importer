import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The target saves on the cast and at the start of each of the caster's turns, losing 1d4 + 1 years
 * on a success or 1 year on a failure, as printed. DDB's Exhaustion on every failed save is wrong:
 * a level comes with each 5 years lost, so the years are rolled with a slot-free utility and the
 * exhaustion and age are tracked by hand.
 */
export default class DoomOfSummerYears extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      noeffect: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Turn Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: { type: "special", value: 1, condition: "At the start of each of your turns" },
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
          generateTarget: true,
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
      {
        init: { name: "Years Lost", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "The target succeeds on its save (1 year on a failure); 1 level of exhaustion per 5 years lost",
          },
          generateTarget: true,
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
          data: {
            roll: { prompt: false, visible: true, formula: "1d4 + 1", name: "Years Lost" },
          },
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
