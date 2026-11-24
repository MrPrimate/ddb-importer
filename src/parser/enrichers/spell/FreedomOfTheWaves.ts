import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB's area data gives the cylinder a 10 ft radius; the text's is 15 ft (10 ft tall), set on the
 * spell so the save inherits it. A creature takes the damage and falls Prone only on a failed save,
 * so a success takes nothing.
 * The caster's optional teleport to a space within the area is a slot-free part of the casting;
 * the creatures that automatically succeed stay text.
 */
export default class FreedomOfTheWaves extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: {
          onSave: "none",
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.target.template": {
          size: "15",
          height: "10",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Vanish into the Deluge",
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
            condition: "As part of casting the spell, if you are within its area",
          },
          // the far edge of the 15-foot-radius area is at most 30 feet away
          rangeOverride: {
            value: "30",
            units: "ft",
            special: "An unoccupied space you can see within the spell's area",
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
