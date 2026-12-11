import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch } from "../data/ActivityShapes";

export default class Heroism extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      stopHealSpellActivity: true,
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Start of Turn Temp HP",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activationPatch({ type: "special", condition: "Start of each creatures turn" }),
        target: null,
        build: {
          generateHealing: true,
          generateAttack: false,
          onsave: false,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@mod", type: "temphp" }),
          noeffect: true,
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        activityMatch: "Cast",
        options: {
          description: "Gain temp hp at the start of your turn",
        },
        changes: [
          DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened"),
        ],
      },
      {
        noCreate: true,
        midiOnly: true,
        name: "Heroism (Automation)",
        macroChanges: [
          { macroType: "spell", macroName: "heroism.js" },
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            `turn=start,damageRoll=@attributes.spell.mod,damageType=temphp,label=${this.data.name} Renewal,fastForwardDamage=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "heroism.js",
    };
  }

}
