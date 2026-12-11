import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, limitedUses, rangePatch } from "../../data/ActivityShapes";

/**
 * Steel Defender (Battle Smith). Improved Defender's benefits to the defender belong to the defender,
 * so this feature carries them, gated on artificer level 15:
 * - 2014 only: a +2 bonus to the defender's Armor Class, an effect the summon applies to it.
 * - Improved Deflection: "Defender Benefits" enchants the defender's Deflect Attack to add a Force
 *   damage activity rolled by the defender. Its Intelligence modifier is the artificer's, read from
 *   the summon flag dnd5e stores on the defender (the summon matches Intelligence).
 */
export default class SteelDefender extends DDBEnricherData {

  static BENEFITS_ACTIVITY = "Defender Benefits";

  static DEFLECTION_ID = "steelDefImpDefl0";

  static BENEFITS_PROFILE_ID = "steelDefBenefit0";

  static ARMOR_CLASS_ID = "steelDefImpAC015";

  // the summon and the enchantment gate their effects on artificer levels, not character levels
  get artificerVisibility(): Partial<I5eActivityVisibility> {
    return { identifier: this.classIdentifier("Artificer") };
  }

  override get activity(): IDDBActivityData {
    const common = {
      noConsumeTargets: true,
      noTemplate: true,
    };
    // the summoned defender's flags.dnd5e.summon.mod is the artificer's Intelligence modifier
    const match = { ability: "int" };
    if (this.is2014) {
      return {
        ...common,
        data: {
          match,
          visibility: this.artificerVisibility,
          // the activity lists its effects, which replaces the automatic links
          effects: [
            { _id: SteelDefender.ARMOR_CLASS_ID, level: { min: 15, max: null } },
          ],
        },
      };
    } else {
      return {
        ...common,
        targetType: "self",
        data: {
          match,
          visibility: this.artificerVisibility,
          bonuses: {
            "ac": "@abilities.int.mod",
            "hp": `@classes.${this.classIdentifier("Artificer")}.levels * 5`,
            "attackDamage": "@abilities.int.mod",
            "healing": "@abilities.int.mod",
          },
        },
      };
    }
  }

  // a defender that died within the last hour returns to life when you spend a spell slot (level 1+)
  get reviveActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: "Revive Defender",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateConsumption: false,
        generateTarget: true,
        generateActivation: true,
        generateUtility: true,
        activationOverride: { type: "action", value: 1, condition: "The defender died within the last hour" },
      },
      overrides: {
        targetType: "creature",
        noTemplate: true,
        data: {
          range: rangePatch({ units: "touch" }),
          consumption: {
            scaling: { allowed: true, max: "9" },
            targets: [
              { type: "spellSlots", value: "1", target: "1", scaling: { mode: "level", formula: "" } },
            ],
          },
        },
      },
    };
  }

  get benefitsActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: SteelDefender.BENEFITS_ACTIVITY,
        type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
      },
      build: {
        generateActivation: true,
        generateConsumption: false,
        generateTarget: true,
        generateRange: true,
        generateDuration: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "After you create your Steel Defender, enchant its Deflect Attack",
        },
        targetOverride: { override: true, affects: { type: "object", count: "1" }, template: {} },
        rangeOverride: rangePatch({ units: "spec", value: null, special: "Your Steel Defender" }),
        durationOverride: durationPatch({ units: "perm", value: "", special: "Until the defender perishes" }),
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        data: {
          visibility: {
            ...this.artificerVisibility,
            level: { min: 15, max: null },
          },
          restrictions: {
            allowMagical: true,
          },
        },
      },
    };
  }

  /** Improved Deflection: a rider, hidden on this feature, rolled by the defender. */
  get deflectionRider(): IDDBAdditionalActivity {
    return {
      init: {
        name: "Improved Deflection",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      },
      build: {
        generateActivation: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "When the defender uses Deflect Attack, the attacker takes the damage",
        },
        generateConsumption: false,
        generateDamage: true,
        damageParts: [
          DDBEnricherData.basicDamagePart({
            number: 1,
            denomination: 4,
            bonus: "@flags.dnd5e.summon.mod",
            types: ["force"],
            scalingMode: "none",
            scalingNumber: null,
          }),
        ],
        generateTarget: true,
        targetOverride: { override: true, affects: { type: "creature", count: "1" }, template: {} },
        generateRange: true,
        rangeOverride: rangePatch({ units: "spec", value: null, special: "The attacker" }),
        generateDuration: true,
        durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
        noeffect: true,
      },
      overrides: {
        id: SteelDefender.DEFLECTION_ID,
        noConsumeTargets: true,
        noTemplate: true,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.reviveActivity,
      this.benefitsActivity,
      this.deflectionRider,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...(this.is2014
        ? [{
          name: "Improved Defender: Armor Class",
          // DDB's summon is unnamed; without this the effect also links to Defender Benefits as a profile
          activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SUMMON],
          options: {
            transfer: false,
            disabled: false,
            durationSeconds: null,
            expiry: null,
            description: "The steel defender gains a +2 bonus to Armor Class.",
          },
          changes: [
            DDBEnricherData.ChangeHelper.addChange("2", 20, "system.attributes.ac.bonus"),
          ],
          data: {
            _id: SteelDefender.ARMOR_CLASS_ID,
            flags: { ddbimporter: { effectIdLevel: { min: 15, max: null } } },
          },
        }]
        : []),
      {
        type: "enchant",
        name: "Improved Defender: Defender Benefits",
        activityMatch: SteelDefender.BENEFITS_ACTIVITY,
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Adds Improved Deflection to the Steel Defender's Deflect Attack.",
        },
        data: {
          _id: SteelDefender.BENEFITS_PROFILE_ID,
          system: { magical: false },
          flags: {
            ddbimporter: {
              activityRiders: [SteelDefender.DEFLECTION_ID],
              effectRiders: [],
              effectIdLevel: { min: 15, max: null },
            },
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "",
        spent: null,
      }),
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbSteelDefender">
<p><strong>Implementation Details</strong></p>
<p>From Artificer level 15, Improved Defender's benefits to the defender are added here.${this.is2014 ? " The summon activity gives the defender its +2 bonus to Armor Class." : ""} After creating the defender, use Defender Benefits and enchant its Deflect Attack: this adds Improved Deflection to the defender as its own damage activity, using your Intelligence modifier.</p>
</section>`,
    };
  }

}
