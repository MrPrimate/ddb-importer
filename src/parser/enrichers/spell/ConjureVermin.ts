import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { specialRange } from "../data/ActivityShapes";

/**
 * Conjure Vermin (D&D Beyond Drops, December 2026), built as Conjure Animals 2024 is: a summon of a
 * Large swarm, and a slot-free save for the swarm's damage. A creature that enters the swarm's space
 * or starts its turn within 5 feet of it makes a Dexterity save: 3d10 Piercing and Poisoned until the
 * start of its next turn on a failure, half damage only on a success; 1d10 more per slot level
 * above 4. The caster's Half Cover near the swarm and moving it are left to the description.
 */
export default class ConjureVermin extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getConjureVermin;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      profileKeys: [
        { count: 1, name: "ConjureVermin" },
      ],
      summons: {
        "match": {
          "proficiency": false,
          "attacks": false,
          "saves": true,
        },
        "bonuses": {
          "ac": "",
          "hp": "",
          "attackDamage": "",
          "saveDamage": "(@item.level - 4)d10",
          "healing": "",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Swarm Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: {
          type: "special",
          value: null,
          condition: "A creature enters the swarm's space or starts its turn within 5 feet of it, once per turn",
        },
        build: {
          generateRange: true,
          rangeOverride: specialRange("Within 5 feet of the swarm"),
          generateDamage: true,
          generateSave: true,
          saveOverride: {
            ability: ["dex"],
            dc: {
              formula: "",
              calculation: "spellcasting",
            },
          },
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Poisoned",
        activityMatch: "Swarm Damage",
        statuses: ["poisoned"],
        options: {
          description: "Poisoned until the start of its next turn.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            disposition: {
              match: true,
            },
          },
        },
      },
    };
  }
}
