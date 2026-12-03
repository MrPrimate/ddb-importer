import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spiked Shield (Stranger Things: Welcome to the Hellfire Club): Shield Bash, one attack of the Attack
 * action with the shield against a target within 5 feet (proficiency and Strength, 2d6 + Strength
 * piercing), and Spike Salvo, once per dawn (DDB's use) a Magic action 30-foot cone, DC 13 Dexterity,
 * 3d6 piercing, half on a success. The parse merged both into one save rolling 2d6 + 3d6.
 */
export default class SpikedShield extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spike Salvo",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "piercing", scalingMode: "none", scalingNumber: null }),
      ],
      data: {
        damage: { onSave: "half" },
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          template: { count: "", contiguous: false, type: "cone", size: "30", width: "", height: "", units: "ft" },
          affects: { count: "", type: "creature", choice: false, special: "" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Shield Bash",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: { type: "action", value: 1, condition: "One of the attacks of the Attack action" },
          targetOverride: {
            affects: { count: "1", type: "creature", choice: false, special: "" },
          },
        },
        overrides: {
          rangeType: "ft",
          rangeValue: 5,
          noConsumeTargets: true,
          data: {
            // an attack is exempt from the attunement gate other enricher activities get
            visibility: { requireMagic: true },
            attack: { ability: "str", type: { value: "melee", classification: "weapon" } },
            damage: {
              includeBase: false,
              parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "@mod", types: ["piercing"] })],
            },
          },
        },
      },
    ];
  }

}
