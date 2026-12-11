import DDBEnricherData from "../data/DDBEnricherData";
import { activationPatch } from "../data/ActivityShapes";

export default class IrresistibleDance extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          // in 2014 the save is a follow-up to the cast; in 2024 it is the cast itself and concentrates
          generateDuration: this.is2014,
          durationOverride: this.is2014 ? { units: "inst", concentration: false } : null,
          generateSave: true,
          generateDamage: false,
          generateTarget: true,
          generateActivation: true,
          noSpellslot: this.is2014,
        },
        overrides: {
          data: {
            activation: activationPatch({
              type: "special",
              override: this.is2014,
            }),
          },
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  get effects2014(): IDDBEffectHint[] {
    return [
      {
        name: "Comic Dancing",
        activityMatch: "Cast",
        macroChanges: [
          { macroType: "spell", macroName: "irresistibleDance.js" },
        ],
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("dex"),
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        data: {
          flags: {
            dae: {
              macroRepeat: "startEveryTurn",
            },
          },
        },
      },
    ];
  }

  get effects2024(): IDDBEffectHint[] {
    return [
      {
        // a successful save still dances until the end of the target's next turn
        name: "Comic Dancing",
        onSave: true,
        options: {
          expiry: "targetEnd",
        },
      },
      {
        name: `Comic Dancing and Charmed`,
        statuses: ["Charmed"],
        options: {
          durationSeconds: 60,
        },
        macroChanges: [
          { macroType: "spell", macroName: "irresistibleDance.js" },
        ],
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange("dex"),
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        data: {
          flags: {
            dae: {
              macroRepeat: "startEveryTurn",
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return this.is2014 ? this.effects2014 : this.effects2024;
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "irresistibleDance.js",
    };
  }

}
