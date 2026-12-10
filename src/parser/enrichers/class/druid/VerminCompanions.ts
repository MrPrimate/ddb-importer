import { logger } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

interface IBitingMenaceTier {
  /** Fixed rider activity id, named by the enchantment profile of the same tier. */
  id: string;
  /** Fixed enchantment profile id. */
  profileId: string;
  name: string;
  min: number | null;
  max: number | null;
  types: string[];
  /** Vermin Dominion's Biting Assault: a Strength save against the druid's DC or Prone. */
  assault: boolean;
}

/**
 * Vermin Companions (Circle of Vermin, D&D Beyond Drops December 2026). Wild Companion's Find
 * Familiar may take the Swarm of Bats, Swarm of Piranhas or Swarm of Rats form, so this adds those
 * summons: one for a use of Wild Shape, one for a level 1 spell slot, as Wild Companion offers both.
 * The familiar stays fey.
 *
 * Every benefit Circle of Vermin gives the swarm belongs to the swarm, so this feature carries them all,
 * gated on druid level:
 * - Strengthened Swarm (6) Greater Vigor: summon bonuses of three times the druid level in Hit
 *   Points and the Wisdom modifier to AC, read from the subclass's Greater Vigor scale (0 before 6).
 * - Strengthened Swarm (6) Scamper: a Climb Speed equal to the swarm's Speed, an effect the summons
 *   apply to the creature.
 * - Biting Menace and Underfoot are the swarm's own, so "Swarm Benefits" enchants one of the
 *   summoned swarm's items (its Bites) to add them as activities. The enchantment profile follows
 *   druid level: Biting Menace deals Piercing damage, may deal Necrotic instead from level 6 (Vile
 *   Bites), and from level 14 also forces Vermin Dominion's Biting Assault save against the druid's
 *   spell save DC, fixed when the enchantment is applied.
 */
export default class VerminCompanions extends DDBEnricherData {

  static WILD_SHAPE_ACTIVITY = "Swarm Familiar (Wild Shape)";

  static SPELL_SLOT_ACTIVITY = "Swarm Familiar (Spell Slot)";

  static BENEFITS_ACTIVITY = "Swarm Benefits";

  static UNDERFOOT_ID = "verminUnderfoot0";

  static SCAMPER_ID = "verminScamper006";

  static PRONE_ID = "verminBiteProne0";

  static BITING_MENACE_TIERS: IBitingMenaceTier[] = [
    {
      id: "verminBiteMen003",
      profileId: "verminSwarmBen03",
      name: "Biting Menace",
      min: null,
      max: 5,
      types: ["piercing"],
      assault: false,
    },
    {
      id: "verminBiteMen006",
      profileId: "verminSwarmBen06",
      name: "Biting Menace (Vile Bites)",
      min: 6,
      max: 13,
      types: ["piercing", "necrotic"],
      assault: false,
    },
    {
      id: "verminBiteMen014",
      profileId: "verminSwarmBen14",
      name: "Biting Menace (Biting Assault)",
      min: 14,
      max: null,
      types: ["piercing", "necrotic"],
      assault: true,
    },
  ];

  // the summons and the enchantment gate their effects on druid levels, not character levels
  get druidVisibility(): Partial<I5eActivityVisibility> {
    return { identifier: this.classIdentifier("Druid") };
  }

  get swarmBonuses(): I5eSummonsBonuses {
    const vigor = `@scale.${this.subclassIdentifier("Circle of Vermin")}.greater-vigor`;
    return {
      ac: `min(1, ${vigor}) * @abilities.wis.mod`,
      hp: vigor,
      attackDamage: "",
      saveDamage: "",
      healing: "",
    };
  }

  // the Wild Shape consumption link must not reach the spell slot summon
  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: [VerminCompanions.SPELL_SLOT_ACTIVITY],
      descriptionSuffix: this.is2014 ? undefined : `
<section class="secret ddbSecret" id="secret-ddbVerminCompanions">
<p><strong>Implementation Details</strong></p>
<p>The Swarm Familiar activities summon your swarm familiar. From Druid level 6 they also apply Strengthened Swarm's Greater Vigor (Hit Points and AC) and Scamper (Climb Speed) to it.</p>
<p>After summoning, use Swarm Benefits and enchant the swarm's Bites. This adds Biting Menace and Underfoot to the swarm as its own activities. Biting Menace follows your Druid level: from level 6 it can deal Necrotic damage (Vile Bites), and from level 14 it also forces Vermin Dominion's Biting Assault save against your spell save DC.</p>
</section>`,
    };
  }

  _swarmSummon(name: string, wildShape: boolean): IDDBAdditionalActivity {
    return {
      init: {
        name,
        type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      },
      build: {
        generateActivation: true,
        generateConsumption: true,
        generateRange: true,
        generateTarget: true,
        generateDuration: true,
        activationOverride: { type: "action", value: 1, condition: "" },
        durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
        ...(wildShape
          ? {}
          : {
            consumptionOverride: {
              targets: [
                {
                  type: "spellSlots",
                  value: "1",
                  target: "1",
                  scaling: { mode: "level", formula: "" },
                },
              ],
              scaling: { allowed: true, max: "9" },
            },
          }),
      },
      overrides: {
        rangeType: "ft",
        rangeValue: 10,
        noTemplate: true,
        ...(wildShape
          ? {
            addItemConsume: true,
            itemConsumeTargetName: "Wild Shape",
          }
          : {}),
        data: {
          creatureTypes: ["fey"],
          // the familiar is Friendly; Underfoot's enemy filter is relative to the swarm's disposition
          match: { disposition: true },
          bonuses: this.swarmBonuses,
          visibility: this.druidVisibility,
        },
        func: async ({ activity }) => {
          const parser = this.ddbParser;
          // the feature is not a summoning feature in DDB's terms, so the parser built no companion
          // factory for it; the Find Familiar profiles live behind that factory
          if (!("createCompanionFactory" in parser)) return;
          try {
            if (!parser.ddbCompanionFactory) parser.createCompanionFactory();
            await parser.ddbCompanionFactory.addCRSummoning(activity);
          } catch (err) {
            logger.warn("Unable to add the swarm familiar profiles to Vermin Companions", { err, activity });
          }
        },
      },
    };
  }

  get benefitsActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: VerminCompanions.BENEFITS_ACTIVITY,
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
          condition: "After you summon your swarm familiar, enchant its Bites",
        },
        targetOverride: { override: true, affects: { type: "object", count: "1" }, template: {} },
        rangeOverride: { value: null, units: "spec", special: "Your swarm familiar" },
        durationOverride: durationPatch({ units: "perm", value: "", special: "Until the familiar disappears" }),
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        data: {
          visibility: this.druidVisibility,
          restrictions: {
            allowMagical: true,
          },
        },
      },
    };
  }

  /** One Biting Menace per tier; each is a rider, hidden on this feature, usable on the swarm. */
  bitingMenaceRider(tier: IBitingMenaceTier): IDDBAdditionalActivity {
    const damageParts = [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: tier.types, scalingMode: "none", scalingNumber: null })];
    const condition = "The swarm ends its turn in another creature's space";
    return {
      init: {
        name: tier.name,
        type: tier.assault ? DDBEnricherData.ACTIVITY_TYPES.SAVE : DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      },
      build: {
        generateActivation: true,
        activationOverride: { type: "special", value: null, condition },
        generateConsumption: false,
        generateDamage: true,
        damageParts,
        // the damage lands either way; the save only decides Prone
        ...(tier.assault
          ? {
            generateSave: true,
            saveOverride: { ability: ["str"], dc: { calculation: "wis", formula: "" } },
            onSave: "full",
          }
          : {}),
        generateTarget: true,
        targetOverride: { override: true, affects: { type: "creature", count: "1" }, template: {} },
        generateRange: true,
        rangeOverride: { value: null, units: "spec", special: "A creature in the swarm's space" },
        generateDuration: true,
        durationOverride: durationPatch({ units: "inst", value: "", special: "" }),
        noeffect: !tier.assault,
      },
      overrides: {
        id: tier.id,
        noConsumeTargets: true,
        noTemplate: true,
      },
    };
  }

  get underfootRider(): IDDBAdditionalActivity {
    return {
      init: {
        name: "Underfoot",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateActivation: true,
        activationOverride: {
          type: "special",
          value: null,
          condition: "While the swarm is not Incapacitated and its Speed is above 0",
        },
        generateConsumption: false,
        generateDuration: true,
        durationOverride: durationPatch({ units: "perm", value: "", special: "" }),
      },
      overrides: {
        id: VerminCompanions.UNDERFOOT_ID,
        noConsumeTargets: true,
        targetType: "enemy",
        data: {
          // the difficult terrain spares the swarm's allies by disposition
          target: {
            override: true,
            affects: { type: "enemy" },
            template: { contiguous: false, type: "radius", size: "5", units: "ft" },
          },
          range: { override: true, value: null, units: "self", special: "" },
          behaviors: [
            DDBEnricherData.BehaviorHelper.difficultTerrain(),
          ],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      this._swarmSummon(VerminCompanions.WILD_SHAPE_ACTIVITY, true),
      this._swarmSummon(VerminCompanions.SPELL_SLOT_ACTIVITY, false),
      this.benefitsActivity,
      ...VerminCompanions.BITING_MENACE_TIERS.map((tier) => this.bitingMenaceRider(tier)),
      this.underfootRider,
    ];
  }

  get benefitsProfiles(): IDDBEffectHint[] {
    return VerminCompanions.BITING_MENACE_TIERS.map((tier) => ({
      type: "enchant",
      name: tier.assault
        ? "Vermin Dominion: Swarm Benefits"
        : tier.min ? "Strengthened Swarm: Swarm Benefits" : "Vermin Companions: Swarm Benefits",
      activityMatch: VerminCompanions.BENEFITS_ACTIVITY,
      // the save is rolled on the swarm, so its DC is the druid's, fixed when the enchantment is applied
      changes: tier.assault
        ? [
          DDBEnricherData.ChangeHelper.overrideChange("", 20, "activities[save].save.dc.calculation"),
          DDBEnricherData.ChangeHelper.overrideChange("@abilities.wis.dc", 20, "activities[save].save.dc.formula"),
        ]
        : [],
      originReplacement: tier.assault,
      options: {
        durationSeconds: null,
        expiry: null,
        description: `Adds ${tier.name} and Underfoot to the swarm familiar.`,
      },
      data: {
        _id: tier.profileId,
        system: { magical: false },
        flags: {
          ddbimporter: {
            activityRiders: [tier.id, VerminCompanions.UNDERFOOT_ID],
            effectRiders: [],
            effectIdLevel: { min: tier.min, max: tier.max },
          },
        },
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        name: "Strengthened Swarm: Scamper",
        activitiesMatch: [VerminCompanions.WILD_SHAPE_ACTIVITY, VerminCompanions.SPELL_SLOT_ACTIVITY],
        changes: [
          // resolved from the summoned swarm when it is summoned
          {
            ...DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.climb"),
            replacement: "target",
          },
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "The swarm familiar can move up, down and across vertical surfaces and along ceilings, and has a Climb Speed equal to its Speed.",
        },
        data: {
          _id: VerminCompanions.SCAMPER_ID,
          flags: { ddbimporter: { effectIdLevel: { min: 6, max: null } } },
        },
      },
      {
        name: "Prone",
        activityMatch: "Biting Menace (Biting Assault)",
        statuses: ["prone"],
        data: { _id: VerminCompanions.PRONE_ID },
      },
      ...this.benefitsProfiles,
    ];
  }

}
