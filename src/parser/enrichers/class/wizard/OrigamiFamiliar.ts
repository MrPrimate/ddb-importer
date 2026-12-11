import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activitySave, durationPatch, rangePatch, specialActivation, targetPatch } from "../../data/ActivityShapes";

/**
 * Origami Mage: DDB builds every familiar command as a 15-foot save. Only Last Resort is one (one
 * creature, Dexterity against your spell save DC, Blinded for a minute); the rest are commands.
 * They stay the wizard's, since each is a command and Last Resort uses the wizard's save DC. The
 * familiar comes from the Find Familiar spell, so its origami form (a Construct with Poison and
 * Psychic Immunity, and Poisoned Immunity in 2024) is an effect "Origami Form" applies to it.
 */
export default class OrigamiFamiliar extends DDBEnricherData {

  static command(name: string, condition: string, type: TActivationCost = "action"): IDDBAdditionalActivity {
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
      build: {
        generateConsumption: false,
        generateTarget: true,
        generateActivation: true,
        activationOverride: activityActivation({ type, value: 1, condition }),
      },
      overrides: { targetType: "creature", noConsumeTargets: true, noTemplate: true },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbOrigamiFamiliar">
<p><strong>Implementation Details</strong></p>
<p>Use Origami Form on your familiar when it appears to make it a Construct with its Immunities. Its abilities stay here as your commands; Last Resort uses your spell save DC.</p>
</section>`,
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Last Resort",
      targetType: "creature",
      targetCount: 1,
      activationType: "action",
      activationCondition: "Your origami familiar dives at a creature (the familiar is destroyed when the effect ends)",
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: "5", override: true }),
        save: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
      },
    };
  }

  get origamiFormActivity(): IDDBAdditionalActivity {
    return {
      init: { name: "Origami Form", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
      build: {
        generateActivation: true,
        generateConsumption: false,
        generateTarget: true,
        generateRange: true,
        generateDuration: true,
        activationOverride: specialActivation("When your familiar appears"),
        targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
        rangeOverride: rangePatch({ units: "spec", value: null, special: "Your familiar" }),
        durationOverride: durationPatch({ units: "perm", value: "", special: "Until the familiar disappears" }),
      },
      overrides: { noConsumeTargets: true, noTemplate: true },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.origamiFormActivity,
      OrigamiFamiliar.command("Camouflage", "Command your familiar to flatten into a paper form (Investigation check against your spell save DC to discern it)", "special"),
      OrigamiFamiliar.command("Revert Camouflage", "The familiar shifts back into its origami form"),
      OrigamiFamiliar.command("Reconnaissance", "The familiar listens for 1 minute within 15 feet, then returns with a transcript"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Origami Form",
        activityMatch: "Origami Form",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "The familiar is an origami Construct with Immunity to Poison and Psychic damage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("construct", 20, "system.details.type.value"),
          DDBEnricherData.ChangeHelper.damageImmunityChange("poison"),
          DDBEnricherData.ChangeHelper.damageImmunityChange("psychic"),
          ...(this.is2014 ? [] : [DDBEnricherData.ChangeHelper.conditionImmunityChange("poisoned")]),
        ],
      },
      {
        name: "Last Resort",
        activityMatch: "Last Resort",
        statuses: ["blinded"],
        options: {
          durationSeconds: 60,
          description: "Blinded by the unfurled paper. The target, or a creature that can touch it, can take an action to make a Strength check against the spell save DC, ending the effect on a success.",
        },
      },
    ];
  }

}
