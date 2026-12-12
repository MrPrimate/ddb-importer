import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation, activityTarget, activityTemplate, attackPatch, damagePatch, instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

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
        damage: damagePatch({ onSave: "half" }),
        range: selfRange(),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ type: "cone", size: "30" }),
        }),
        duration: instantDuration(),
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
          activationOverride: actionActivation("One of the attacks of the Attack action"),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          rangeType: "ft",
          rangeValue: 5,
          noConsumeTargets: true,
          // an attack is exempt from the attunement gate other enricher activities get
          requireMagic: true,
          data: {
            attack: attackPatch({ ability: "str", type: "melee", classification: "weapon" }),
            damage: damagePatch({
              includeBase: false,
              parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "@mod", types: ["piercing"] })],
            }),
          },
        },
      },
    ];
  }

}
