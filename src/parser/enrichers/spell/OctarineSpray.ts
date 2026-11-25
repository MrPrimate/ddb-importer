import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Prismatic Spray's shape, as the official dnd5e copy builds it: one Constitution save whose 20d6
 * offers the five damage rays' types (DDB sends five parts, which would roll them all), and a
 * slot-free end-of-turn save for each lasting ray. The d8 per target and ray 8's extra rays are
 * rolled by hand; midi offers the two lasting rays as a choice.
 */
export default class OctarineSpray extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 20,
          denomination: 6,
          types: ["psychic", "necrotic", "force", "radiant", "thunder"],
          scalingMode: "none",
          scalingNumber: null,
        }),
      ],
      data: {
        damage: { onSave: "half" },
        midiProperties: { chooseEffects: true },
      },
    };
  }

  /** A slot-free save at the end of each of an affected target's turns. */
  static raySave(name: string, ability: string, condition: string): IDDBAdditionalActivity {
    return {
      init: {
        name,
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      },
      build: {
        generateSave: true,
        generateDamage: false,
        generateActivation: true,
        generateTarget: true,
        generateRange: true,
        generateConsumption: false,
        noSpellslot: true,
        noeffect: true,
        generateDuration: true,
        durationOverride: { units: "inst", concentration: false },
        activationOverride: {
          type: "special",
          value: null,
          condition,
        },
        saveOverride: {
          ability: [ability],
          dc: { calculation: "spellcasting", formula: "" },
        },
        rangeOverride: { units: "any" },
        targetOverride: {
          affects: { count: "1", type: "creature", choice: false, special: "" },
        },
      },
      overrides: {
        noConsumeTargets: true,
        noSpellslot: true,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      OctarineSpray.raySave(
        "Ray 6 Save (Wis)",
        "wis",
        "At the end of each of the target's turns while it is compelled by ray 6; a success ends it",
      ),
      OctarineSpray.raySave(
        "Ray 7 Save (Con)",
        "con",
        "At the end of each of the target's turns while it is gaining contamination from ray 7; a success ends it",
      ),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Octarine Spray: Compelled (Ray 6)",
        activityMatch: "Cast",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "At the start of each of its turns, it uses all its movement to move toward the closest creature it can see, then uses its action to make a melee attack against a random creature within its reach. A successful Wisdom save at the end of its turn ends this.",
        },
      },
      {
        name: "Octarine Spray: Contaminating (Ray 7)",
        activityMatch: "Cast",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "At the start of each of its turns, it gains one level of contamination. A successful Constitution save at the end of its turn ends this; the levels gained remain.",
        },
      },
    ];
  }

}
