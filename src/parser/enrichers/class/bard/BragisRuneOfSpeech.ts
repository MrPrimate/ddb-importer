import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class BragisRuneOfSpeech extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.SAVE : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Scorn",
      targetType: "creature",
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        range: rangePatch({ units: "ft", value: 30 }),
        save: {
          ability: ["wis"],
          dc: {
            calculation: "spellcasting",
            formula: "",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Eloquence",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateActivation: true,
        },
        overrides: {
          targetType: "self",
          activationType: "bonus",
          addItemConsume: true,
          itemConsumeTargetName: "Bardic Inspiration",
          data: {
            roll: {
              prompt: false,
              visible: false,
              formula: `@scale.${this.classIdentifier("Bard")}.inspiration`,
              name: "Bonus to first Charisma check or save in the next hour",
            },
          },
        },
      },
      {
        init: {
          name: "Vitality",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: true,
          generateActivation: true,
          generateTarget: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `@scale.${this.classIdentifier("Bard")}.inspiration`,
            types: ["temphp"],
          }),
        },
        overrides: {
          activationType: "bonus",
          addItemConsume: true,
          itemConsumeTargetName: "Bardic Inspiration",
          data: {
            range: rangePatch({ units: "ft", value: 30 }),
            target: {
              affects: {
                count: "4",
                type: "ally",
                choice: true,
              },
              prompt: false,
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isAction) return [];
    return [
      {
        name: "Scorn",
        activityMatch: "Scorn",
        options: {
          durationSeconds: 60,
          description: "Disadvantage on attack rolls against the Skald for 1 minute.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("workflow.target.getName('@token.name')", 20, "flags.midi-qol.disadvantage.attack.all"),
        ],
      },
    ];
  }

}
