import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dark Gift. A free Alter Self with no components or concentration, plus the
 * involuntary transformation save once the uses run out.
 */
export default class SecondSkin extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Alternate Form",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          addItemConsume: true,
          addSpellUuid: "Alter Self",
          data: {
            duration: {
              value: "1",
              units: "hour",
              special: "",
              concentration: false,
              override: true,
            },
            spell: {
              // no components or concentration; dnd5e 6.0 reads the latter only from the ignored properties
              properties: ["vocal", "somatic", "material", "concentration"],
              spellbook: false,
            },
          },
        },
      },
      {
        init: {
          name: "Involuntary Change",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateTarget: true,
          generateActivation: true,
          generateEffects: true,
          saveOverride: {
            ability: ["cha"],
            dc: {
              calculation: "",
              formula: "13 + @prof",
            },
          },
          activationOverride: {
            type: "special",
            value: null,
            condition: "No uses remain",
          },
        },
        overrides: {
          noConsumeTargets: true,
          targetType: "self",
          rangeSelf: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Unable to Change",
        activityMatch: "Involuntary Change",
        options: {
          durationSeconds: 6,
        },
        riderStatuses: ["stunned"],
      },
    ];
  }

}
