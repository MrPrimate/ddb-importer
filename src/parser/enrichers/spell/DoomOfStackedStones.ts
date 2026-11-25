import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The caster and three creatures save on the cast and again at the start of each of the caster's
 * turns, so the later saves are a slot-free activity. A failure restrains, and each further failure
 * adds the next condition (Incapacitated, Stunned, Paralyzed, then Petrified), so the stages are
 * separate effects applied on top of each other; a success removes the latest. The turn save joins
 * the spell's concentration so those stages end with it; petrification outlasts the spell, so it
 * comes from its own slot-free activity that does not join. The two extra creatures a failing
 * initial target draws in are picked by hand.
 */
export default class DoomOfStackedStones extends DDBEnricherData {

  static STAGES: { name: string; status: string }[] = [
    { name: "Restrained", status: "Restrained" },
    { name: "Incapacitated", status: "Incapacitated" },
    { name: "Stunned", status: "Stunned" },
    { name: "Paralyzed", status: "Paralyzed" },
    { name: "Petrified", status: "Petrified" },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "4", type: "creature", choice: false, special: "You and three creatures of your choice" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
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
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "Start of each of your turns: a failure adds the next condition, a success removes the latest (and ends the spell for a restrained target other than you)",
          },
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
          generateTarget: true,
          targetOverride: { override: true, affects: { count: "", type: "creature", choice: false, special: "" }, template: {} },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
          data: {
            flags: { ddbimporter: { joinConcentration: true } },
          },
        },
      },
      slotFreeActivity({
        name: "Turned to Stone",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "special", value: 1, condition: "A Paralyzed creature fails its turn save" },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return DoomOfStackedStones.STAGES.map((stage, index) => {
      const petrified = stage.status === "Petrified";
      return {
        name: `Doom of Stacked Stones: ${stage.name}`,
        activitiesMatch: petrified ? ["Turned to Stone"] : (index === 0 ? ["Cast", "Turn Save"] : ["Turn Save"]),
        statuses: [stage.status],
        options: {
          ...(petrified ? { durationSeconds: null } : {}),
          description: petrified
            ? "Turned to stone, which outlasts the spell until the effect is removed. You can see, hear and smell normally but need not eat or breathe; if shatter is cast on you, succeed on a Constitution saving throw against the caster's spell save DC or be killed."
            : `Stage ${index + 1} of the spell's conditions, which add to the previous ones.`,
        },
      };
    });
  }

}
