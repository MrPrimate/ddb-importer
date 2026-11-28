import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The caster attacks with their own weapon, so the spell carries the extra thunder damage on a hit
 * (no dice before 5th level, then 1d8 per cantrip tier) and the movement damage the sheathed target
 * takes (1d8, growing with the same tiers). DDB sends the 2014 range as a Self 5-foot sphere; it
 * is one creature within 5 feet.
 */
export default class BoomingBlade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.useMidiAutomations ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast Spell (Automation)",
      targetType: "creature",
      overrideTemplate: true,
      overrideRange: true,
      noTemplate: true,
      data: {
        range: {
          override: true,
          units: "ft",
          value: "5",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Extra Attack Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          generateAttack: false,
          onsave: false,
          damageParts: [DDBEnricherData.basicDamagePart({
            type: "thunder",
            scalingMode: "whole",
            scalingFormula: "1d8",
          })],
          // noeffect: true,
          generateRange: true,
          rangeOverride: {
            value: "5",
            units: "ft",
          },
          generateTarget: true,
          targetOverride: {
            affects: { type: "creature", count: "1" },
            template: {},
          },
          activationOverride: { type: "special", condition: "The weapon attack hits" },
        },
        overrides: {
          overrideTemplate: true,
          noTemplate: true,
          data: {
            range: {
              override: true,
              value: 5,
              units: "ft",
            },
            damage: {
              critical: {
                allow: true,
              },
            },
            // no extra damage before 5th level; dnd5e reads a cantrip's visibility level from the
            // character level (details.level)
            visibility: { level: { min: 5, max: null } },
          },
        },
      },
      {
        init: {
          name: "Movement Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          generateAttack: false,
          onsave: false,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "thunder" })],
          noeffect: true,
          // the target takes it after moving away, wherever it ends up
          generateRange: true,
          rangeOverride: {
            units: "any",
          },
          generateTarget: true,
          targetOverride: {
            affects: { type: "creature", count: "1" },
            template: {},
          },
          activationOverride: { type: "special", condition: "The target willingly moves 5 feet or more" },
        },
        overrides: {
          overrideTemplate: true,
          noTemplate: true,
          data: {
            _id: "ddbboommovedam01",
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Booming Blade: Sheathed in Booming Energy",
      options: {
        description: `If the target willingly moves 5 feet or more before then, [[/item ${this.data.name} activity="Movement Damage"]](it takes thunder damage), and the spell ends.`,
      },
      midiNever: true,
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.range": {
          value: "5",
          units: "ft",
        },
        "system.target": {
          affects: { count: "1", type: "creature" },
          template: { size: "", type: "" },
        },
      },
    };
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "boomingBlade.js",
    };
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "spell",
      name: "boomingBlade.js",
      triggerPoints: ["postActiveEffects"],
    };
  }

}
