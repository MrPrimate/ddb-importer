import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class DreadAllegiance extends DDBEnricherData {

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const results = [
      {
        init: {
          name: "Choose Bane",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateUtility: true,
        },
        overrides: {
          addItemConsume: true,
        },
      },
      {
        init: {
          name: "Choose Bhaal",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateUtility: true,
        },
        overrides: {
          addItemConsume: true,
        },
      },
      {
        init: {
          name: "Choose Myrkul",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateUtility: true,
        },
        overrides: {
          addItemConsume: true,
        },
      },
      {
        init: {
          name: "Minor Illusion (Bane)",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          noConsumeTargets: true,
          addSpellUuid: "Minor Illusion",
          data: {
            spell: {
              spellbook: false,
            },
          },
        },
      },
      {
        init: {
          name: "Blade Ward (Bhaal)",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          noConsumeTargets: true,
          addSpellUuid: "Blade Ward",
          data: {
            spell: {
              spellbook: false,
            },
          },
        },
      },
      {
        init: {
          name: "Chill Touch (Myrkul)",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          noConsumeTargets: true,
          addSpellUuid: "Chill Touch",
          data: {
            spell: {
              spellbook: false,
            },
          },
        },
      },

    ];

    return results;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dread Allegiance to Bane (Psychic)",
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("psychic", 1),
        ],
        activityMatch: "Choose Bane",
      },
      {
        name: "Dread Allegiance to Bhaal (Poison)",
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("poison", 1),
        ],
        activityMatch: "Choose Bhaal",
      },
      {
        name: "Dread Allegiance to Myrkul (Necrotic)",
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("necrotic", 1),
        ],
        activityMatch: "Choose Myrkul",
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // the daily choice activities consume an item use; DDB ships no action carrying one
      uses: limitedUses({ max: "1", spent: null, period: "lr" }),
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbDreadAllegiance">
<p><strong>Implementation Details</strong></p>
<p>Make a daily choice and apply the appropriate effect.</p>
</section>`,
    };
  }

}
