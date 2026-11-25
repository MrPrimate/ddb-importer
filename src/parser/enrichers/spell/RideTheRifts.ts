import DDBEnricherData from "../data/DDBEnricherData";

/**
 * After the line's save the caster teleports to an unoccupied space within it, so the teleport
 * reaches the line's 60 feet. The level of contamination the caster gains is recorded by hand.
 */
export default class RideTheRifts extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Teleport",
          type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        },
        build: {
          noSpellslot: true,
          generateAttack: false,
          generateConsumption: false,
          generateDamage: false,
          generateDuration: true,
          generateRange: true,
          generateSave: false,
          generateTarget: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "As part of casting the spell, after the line's saving throws",
          },
          rangeOverride: {
            value: "60",
            units: "ft",
            special: "An unoccupied space you can see within the line's area",
          },
          targetOverride: {
            prompt: false,
            affects: {
              count: "1",
              type: "self",
            },
            template: {},
          },
          durationOverride: {
            units: "inst",
            concentration: false,
          },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
          noeffect: true,
        },
      },
    ];
  }

}
