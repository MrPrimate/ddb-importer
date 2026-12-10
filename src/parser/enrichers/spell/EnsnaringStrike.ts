import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

export default class EnsnaringStrike extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return this.is2014 && this.useMidiAutomations ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast (Automation)",
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Restrained",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          generateDamage: false,
          generateTarget: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "special",
          noSpellslot: this.useMidiAutomations,
        },
      },
      {
        init: {
          name: "Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          generateAttack: false,
          onsave: false,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              types: ["piercing"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
          noeffect: true,
        },
        overrides: {
          noTemplate: true,
          activationType: "special",
          activationCondition: "Start of Targets Turn",
        },
      },
      {
        // the target, or a creature that can reach it, takes an action to try to free it
        init: { name: "Escape Check", type: DDBEnricherData.ACTIVITY_TYPES.CHECK },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          generateConsumption: false,
          noSpellslot: true,
          checkOverride: {
            ability: this.is2014 ? "str" : "",
            associated: this.is2014 ? [] : ["ath"],
            dc: { calculation: "spellcasting", formula: "" },
          },
        },
        overrides: { noeffect: true, noTemplate: true, activationType: "action" },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const automationEffects: IDDBEffectHint[] = this.is2014
      ? [
        {
          name: `${this.data.name} (Automation)`,
          activityMatch: "Cast (Automation)",
          midiOnly: true,
          midiChanges: [
            DDBEnricherData.ChangeHelper.unsignedAddChange("@spellLevel", 20, "flags.midi-qol.ensnaringStrike.level"),
          ],
          onUseMacroChanges: [
            { macroPass: "postActiveEffects", macroType: "spell", macroName: "ensnaringStrike.js", document: this.data },
          ],
          data: {
            flags: {
              dae: {
                specialDuration: [],
                selfTargetAlways: true,
                selfTarget: true,
              },
            },
          },
        },
      ]
      : [];
    return [
      {
        name: `${this.data.name}: Restrained`,
        statuses: ["Restrained"],
        activityMatch: "Save vs Restrained",
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            `turn=start,damageRoll=(@spellLevel)d6,damageType=piercing,label=${this.data.name}: Entangled,actionSave=roll,rollType=check,saveAbility=str,saveDC=@attributes.spell.dc,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
      ...automationEffects,
    ];
  }

  override get itemMacro(): IDDBItemMacro | null {
    if (!this.is2014) return null;
    return {
      type: "spell",
      name: "ensnaringStrike.js",
    };
  }
}
