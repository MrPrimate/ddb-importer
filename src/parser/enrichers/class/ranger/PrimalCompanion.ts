import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, rangePatch, usesPatch } from "../../data/ActivityShapes";

interface IBeastBenefitsTier {
  profileId: string;
  name: string;
  min: number;
  max: number | null;
  /** Bestial Fury's rider activity, absent before level 11. */
  riderId?: string;
}

/**
 * Primal Companion. On 2024 builds the later Beast Master benefits that belong to the beast ride on
 * "Beast Benefits", an enchantment the ranger applies to the summoned beast's Beast's Strike, its
 * profile following ranger level: Exceptional Training (7) lets the strike deal Force damage, and
 * Bestial Fury (11) adds a Force damage activity equal to Hunter's Mark's bonus damage, 1d6, or
 * 1d10 once Foe Slayer (20) raises the mark's die.
 */
export default class PrimalCompanion extends DDBEnricherData {

  static BENEFITS_ACTIVITY = "Beast Benefits";

  static BESTIAL_FURY = "Bestial Fury";

  static BENEFITS_TIERS: IBeastBenefitsTier[] = [
    { profileId: "beastBenefits007", name: "Exceptional Training", min: 7, max: 10 },
    { profileId: "beastBenefits011", name: "Bestial Fury", min: 11, max: 19, riderId: "beastBestialFu06" },
    { profileId: "beastBenefits020", name: "Bestial Fury (Foe Slayer)", min: 20, max: null, riderId: "beastBestialFu10" },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Command",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "bonus",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.is2014
      ? [
        {
          init: {
            name: "Summon",
            type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
          },
          build: {
            generateRange: true,
            generateSummon: true,
            generateConsumption: true,
          },
          overrides: {
            id: "summonPriCSclNe1",
            summons: {
              "bonuses": {
                "attackDamage": "@prof",
              },
              match: {
                proficiency: true,
                attacks: true,
                saves: true,
              },
            },
          },
        },
        {
          init: {
            name: "Summon With Spell Slot",
            type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
          },
          build: {
          },
          overrides: {
            activationType: "action",
            activationCondition: "Takes 1 minute to be restored to life",
            data: {
              activity: {
                id: "summonPriCSclNe1",
              },
              consumption: {
                targets: [
                  {
                    type: "spellSlots",
                    value: "1",
                    target: "1",
                    scaling: { mode: "level", formula: "" },
                  },
                ],
                scaling: {
                  allowed: true,
                  max: "",
                },
                spellSlot: true,
              },
              uses: usesPatch({ spent: null, max: "" }),
              midiProperties: {
                confirmTargets: "default",
              },
            },
          },
        },
      ]
      : [
        {
          action: {
            name: "Primal Companion: Summon",
            type: "class",
          },
          overrides: {
            id: "summonPriCSclNe1",
          },
        },
        {
          action: {
            name: "Primal Companion: Restore Beast",
            type: "class",
          },
        },
        this.benefitsActivity,
        ...PrimalCompanion.BENEFITS_TIERS.flatMap((tier) => (tier.riderId
          ? [this.bestialFuryRider(tier.riderId, tier.min === 20 ? 10 : 6)]
          : [])),
      ];
  }

  get benefitsActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: PrimalCompanion.BENEFITS_ACTIVITY,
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
          condition: "After you summon your beast, enchant its Beast's Strike",
        },
        targetOverride: { override: true, affects: { type: "object", count: "1" }, template: {} },
        rangeOverride: rangePatch({ units: "spec", value: null, special: "Your Primal Companion beast" }),
        durationOverride: durationPatch({ units: "perm", value: "", special: "Until the beast vanishes" }),
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        data: {
          // the profiles' level gates count ranger levels; nothing to enchant before Exceptional Training
          visibility: {
            identifier: this.classIdentifier("Ranger"),
            level: { min: 7, max: null },
          },
          restrictions: {
            type: "weapon",
            allowMagical: true,
          },
        },
      },
    };
  }

  /** Bestial Fury's extra Force damage, a rider hidden here and usable on the beast's Beast's Strike. */
  bestialFuryRider(id: string, denomination: number): IDDBAdditionalActivity {
    return {
      init: {
        name: PrimalCompanion.BESTIAL_FURY,
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      },
      build: {
        generateActivation: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "The first time each turn the beast hits a creature under your Hunter's Mark",
        },
        generateConsumption: false,
        generateDamage: true,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination, types: ["force"], scalingMode: "none", scalingNumber: null })],
        generateTarget: true,
        targetOverride: { override: true, affects: { type: "creature", count: "1" }, template: {} },
        generateRange: true,
        rangeOverride: rangePatch({ units: "spec", value: null, special: "The creature the beast hit" }),
        generateDuration: true,
        durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
        noeffect: true,
      },
      overrides: {
        id,
        // the extra dice double when Beast's Strike crits
        allowCritical: true,
        noConsumeTargets: true,
        noTemplate: true,
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return PrimalCompanion.BENEFITS_TIERS.map((tier) => ({
      type: "enchant",
      name: `Beast Benefits: ${tier.name}`,
      activityMatch: PrimalCompanion.BENEFITS_ACTIVITY,
      changes: [
        // Exceptional Training: the strike may deal Force damage instead of its normal type
        DDBEnricherData.ChangeHelper.addChange("force", 20, "system.damage.base.types"),
        DDBEnricherData.ChangeHelper.overrideChange("icons/creatures/claws/claw-talons-glowing-purple.webp", 20, "img"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: tier.riderId
          ? "The beast's strikes can deal Force damage, and it gains Bestial Fury's extra Force damage."
          : "The beast's strikes can deal Force damage.",
      },
      data: {
        _id: tier.profileId,
        system: { magical: false },
        flags: {
          ddbimporter: {
            activityRiders: tier.riderId ? [tier.riderId] : [],
            effectRiders: [],
            effectIdLevel: { min: tier.min, max: tier.max },
          },
        },
      },
    }));
  }

  override get override(): IDDBOverrideData | null {
    if (this.is2014) return null;
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbPrimalCompanion">
<p><strong>Implementation Details</strong></p>
<p>From level 7, after summoning your beast use Beast Benefits and enchant its Beast's Strike. This applies Exceptional Training (the strike can deal Force damage) and, from level 11, adds Bestial Fury's extra Force damage to the beast as its own activity (1d10 from level 20, with Foe Slayer).</p>
</section>`,
    };
  }

  override get parseAllChoiceFeatures(): boolean {
    return true;
  }

}
