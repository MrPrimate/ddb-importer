import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

export default class BrandingSmite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ critical: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.is2014 && this.useMidiAutomations
      ? [
        {
          init: {
            name: "Cast (Automation)",
            type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          },
          build: {
            generateConsumption: true,
            generateSave: false,
            generateDamage: false,
            generateHealing: false,
            generateRange: false,
            generateActivation: true,
          },
          overrides: {
            activationType: "bonus",

          },
        },
      ]
      : [];
  }

  override get clearAutoEffects(): boolean {
    return this.is2014 && this.useMidiAutomations;
  }


  override get effects(): IDDBEffectHint[] {
    const midiAutomation = this.is2014 && this.useMidiAutomations;
    if (!midiAutomation) {
      // the struck target sheds dim light in a 5-foot radius and can't become invisible until the
      // spell ends; the midi macro handles both itself
      return [
        {
          name: "Smite Brand",
          options: {
            durationSeconds: 60,
          },
          changes: [
            DDBEnricherData.ChangeHelper.upgradeChange("5", 20, "token.light.dim"),
            DDBEnricherData.ChangeHelper.overrideChange("#bb8c25", 20, "token.light.color"),
            DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
            DDBEnricherData.ChangeHelper.overrideChange("starlight", 20, "token.light.animation.type"),
            DDBEnricherData.ChangeHelper.unsignedAddChange("invisible", 20, "system.traits.ci.value"),
          ],
        },
      ];
    }
    return [
      {
        name: `${this.data.name} (Automation)`,
        activityMatch: "Cast (Automation)",
        midiOnly: true,
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("@item.level", 20, "flags.midi-qol.brandingSmite.level"),
        ],
        damageBonusMacroChanges: [
          { macroType: "spell", macroName: "brandingSmite.js", document: this.data },
        ],
        options: {
          durationSeconds: 60,
        },
        daeSpecialDurations: ["1Hit:rwak", "1Hit:mwak"],
        data: {
          flags: {
            dae: {
              selfTarget: true,
              selfTargetAlways: true,
            },
          },
        },
      },
    ];
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag | null {
    if (this.is2014) {
      return {
        type: "spell",
        name: "brandingSmite.js",
        triggerPoints: ["postActiveEffects"],
      };
    }
    return null;
  }

  override get itemMacro(): IDDBItemMacro | null {
    if (this.is2014) {
      return {
        type: "spell",
        name: "brandingSmite.js",
      };
    }
    return null;
  }

}
