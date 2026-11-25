import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Each slot level above 6th adds a target, not damage: DDB's extra-target scaling arrives on the
 * damage modifier and reads as +1 damage per level. A slot-free utility rolls the 1d4 levels of
 * contamination a failed save gives, which are recorded by hand like the caster's own level.
 */
export default class RayOfContamination extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        // the activity owns its target so the count can scale; targetType would also set range to self
        target: {
          override: true,
          prompt: true,
          affects: { count: "@item.level - 5", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 16,
          denomination: 6,
          type: "necrotic",
          scalingMode: "none",
          scalingNumber: null,
        }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Contamination Gained",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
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
            condition: "A target fails its saving throw",
          },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: {},
          },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
          data: {
            roll: {
              prompt: false,
              visible: true,
              formula: "1d4",
              name: "Contamination Levels",
            },
          },
        },
      },
    ];
  }

}
