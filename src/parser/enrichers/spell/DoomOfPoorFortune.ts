import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The curse lands without a save; the Charisma save comes each time the target makes an ability
 * check (also a save from a 2nd-level slot, and an attack roll from 4th), so the cast applies a
 * tracker and the save is a slot-free activity. DDB rolled the caster's 1d4 psychic backlash for
 * lost concentration on the target; it is a slot-free self damage activity, as is the 1 psychic
 * the caster takes when the target still succeeds.
 */
export default class DoomOfPoorFortune extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  static selfDamage(name: string, condition: string, part: I5eDamagePart): IDDBAdditionalActivity {
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
      build: {
        generateDamage: true,
        generateConsumption: false,
        noSpellslot: true,
        noeffect: true,
        generateDuration: true,
        durationOverride: { units: "inst", concentration: false },
        generateActivation: true,
        activationOverride: { type: "special", value: 1, condition },
        generateTarget: true,
        targetOverride: { override: true, affects: { type: "self" }, template: {} },
        generateRange: true,
        rangeOverride: { override: true, units: "self" },
        damageParts: [part],
      },
      overrides: { noConsumeTargets: true, noSpellslot: true },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Charisma Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "Before the target's ability check (saving throw from a 2nd-level slot, attack roll from 4th); it fails on a failed save",
          },
          saveOverride: { ability: ["cha"], dc: { calculation: "spellcasting", formula: "" } },
          generateTarget: true,
          targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
      DoomOfPoorFortune.selfDamage(
        "Target Succeeds",
        "The target ultimately succeeds on its roll",
        DDBEnricherData.basicDamagePart({ bonus: "1", type: "psychic", scalingMode: "none", scalingNumber: null }),
      ),
      DoomOfPoorFortune.selfDamage(
        "Lost Concentration",
        "You lose concentration on the spell",
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "psychic", scalingMode: "none", scalingNumber: null }),
      ),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Doom of Poor Fortune",
        activityMatch: "Cast",
        options: {
          description: "Before you make an ability check, make a Charisma saving throw against the caster's spell save DC; on a failure the check fails. From a 2nd-level slot a required saving throw is made as a Charisma save instead, unless the required one is harder; from a 4th-level slot you also save before each attack roll, which fails on a failure.",
        },
      },
    ];
  }

}
