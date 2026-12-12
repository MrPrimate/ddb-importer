import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, descriptionPatch } from "../../data/ActivityShapes";

export default class BlessedHealer extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      name: "Heal Self",
      targetType: "self",
      addScalingMode: "amount",
      addScalingFormula: "1",
      data: {
        description: descriptionPatch({ chatFlavor: "Choose level of spell for scaling" }),
        consumption: consumptionPatch({ scaling: "9" }),
        healing: DDBEnricherData.basicDamagePart({
          bonus: "3",
          types: ["healing"],
          scalingMode: "whole",
          scalingFormula: "1",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "item",
        midiOnly: true,
        onUseMacroChanges: [
          {
            macroPass: "postActiveEffects",
            macroType: "feat",
            macroName: "blessedHealer.js",
            document: this.data,
          },
        ],
      },
    ];
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "feat",
      name: "blessedHealer.js",
    };
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "feat",
      name: "blessedHealer.js",
      triggerPoints: ["postActiveEffects"],
    };
  }

}
