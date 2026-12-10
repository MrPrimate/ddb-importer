import Generic from "../Generic";
import { durationPatch, rangePatch } from "../../data/ActivityShapes";

/**
 * Investment of the Chain Master changes the familiar Find Familiar calls: it gains a flying or a
 * swimming speed of 40 feet and uses the warlock's spell save DC. The dnd5e SRD pack offers that
 * as two open summons of a CR 0 beast, each carrying the speed as an effect on the summoned
 * creature. The Quick Attack and Resistance actions DDB lists are still built by the Generic
 * fallback this extends. The familiar's attack benefit is the familiar's, so "Familiar Benefits"
 * enchants one of its attacks: in 2024 it may deal Necrotic or Radiant damage instead of
 * Bludgeoning, Piercing or Slashing (both types are added); in 2014 its weapon attacks count as
 * magical (the Magical property).
 */
export default class EldritchInvocationsInvestmentOfTheChainMaster extends Generic {

  static BENEFITS_ACTIVITY = "Familiar Benefits";

  static FAMILIARS = [
    { name: "Find Familiar with Flight", effect: "Investment of Flight", speed: "fly" },
    { name: "Find Familiar with Swimming", effect: "Investment of Swimming", speed: "swim" },
  ];

  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbInvestmentOfTheChainMaster">
<p><strong>Implementation Details</strong></p>
<p>After your familiar appears, use Familiar Benefits and enchant one of its attacks: ${this.is2014 ? "the attack is then magical" : "it can then deal Necrotic or Radiant damage instead of its normal type"}.</p>
</section>`,
    };
  }

  /** The Generic fallback builds only the DDB-matched actions unless its own additions are asked for. */
  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the same-named DDB actions run through this enricher too and must not repeat the summons
    if (this.isAction) return [];
    return [
      ...this.familiarSummons,
      this.benefitsActivity,
    ];
  }

  get benefitsActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: EldritchInvocationsInvestmentOfTheChainMaster.BENEFITS_ACTIVITY,
        type: Generic.ACTIVITY_TYPES.ENCHANT,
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
          condition: "After your familiar appears, enchant one of its attacks",
        },
        targetOverride: { override: true, affects: { type: "object", count: "1" }, template: {} },
        rangeOverride: rangePatch({ units: "spec", value: null, special: "Your familiar" }),
        durationOverride: durationPatch({ units: "perm", value: "", special: "Until the familiar disappears" }),
      },
      overrides: {
        noConsumeTargets: true,
        noTemplate: true,
        data: {
          restrictions: {
            type: "weapon",
            allowMagical: true,
          },
        },
      },
    };
  }

  get familiarSummons(): IDDBAdditionalActivity[] {
    return EldritchInvocationsInvestmentOfTheChainMaster.FAMILIARS.map((familiar): IDDBAdditionalActivity => ({
      init: {
        name: familiar.name,
        type: Generic.ACTIVITY_TYPES.SUMMON,
      },
      build: {
        generateSummon: true,
        generateActivation: true,
        activationOverride: {
          type: "hour",
          value: 1,
          condition: "",
        },
      },
      overrides: {
        noTemplate: true,
        data: {
          summon: {
            mode: "cr",
            prompt: true,
          },
          match: {
            saves: true,
            disposition: true,
          },
          creatureTypes: ["celestial", "fey", "fiend"],
          profiles: [
            { name: "CR 0 Beast", count: "1", cr: "0", types: ["beast"] },
          ],
        },
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      ...this.familiarEffects,
      {
        type: "enchant",
        name: "Investment of the Chain Master: Familiar Benefits",
        activityMatch: EldritchInvocationsInvestmentOfTheChainMaster.BENEFITS_ACTIVITY,
        changes: this.is2014
          ? [Generic.ChangeHelper.addChange("mgc", 20, "system.properties")]
          : [
            Generic.ChangeHelper.addChange("necrotic", 20, "system.damage.base.types"),
            Generic.ChangeHelper.addChange("radiant", 20, "system.damage.base.types"),
          ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: this.is2014
            ? "The familiar's weapon attacks are magical for overcoming Resistance and Immunity to nonmagical attacks."
            : "The familiar can deal Necrotic or Radiant damage instead of Bludgeoning, Piercing or Slashing damage.",
        },
        data: {
          system: { magical: false },
        },
      },
    ];
  }

  get familiarEffects(): IDDBEffectHint[] {
    return EldritchInvocationsInvestmentOfTheChainMaster.FAMILIARS.map((familiar) => ({
      name: familiar.effect,
      activityMatch: familiar.name,
      options: {
        durationSeconds: null,
        description: `The familiar has a ${familiar.speed === "fly" ? "Fly" : "Swim"} Speed of 40 feet.`,
      },
      changes: [
        Generic.ChangeHelper.upgradeChange("40", 20, `system.attributes.movement.speeds.${familiar.speed}`),
      ],
    }));
  }

}
