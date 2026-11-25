import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The cast lays out the feast; each creature of the caster's choice that eats heals with the slot-free
 * Feast (the Hit Dice, exhaustion and short rest benefits are applied by hand). The Constitution
 * save comes at the end of the duration, not on the cast, and a failure poisons for 1 hour.
 */
export default class CharnelBanquet extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      stopHealSpellActivity: true,
      noeffect: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Feast",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "A creature of your choice eats of the carrion; it also recovers Hit Dice, removes exhaustion and gains a short rest's benefits",
          },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: {},
          },
          healingPart: DDBEnricherData.basicDamagePart({ number: 10, denomination: 6, types: ["healing"], scalingMode: "none", scalingNumber: null }),
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
      {
        init: {
          name: "End of the Feast",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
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
            condition: "At the end of the duration, each creature that ate",
          },
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "", type: "creature", choice: false, special: "" },
            template: {},
          },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
          noTemplate: true,
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Charnel Banquet: Poisoned",
        activityMatch: "End of the Feast",
        statuses: ["Poisoned"],
        options: {
          durationSeconds: 3600,
        },
      },
    ];
  }

}
