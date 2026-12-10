import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

export default class ColorSpray extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    if (this.is2014) {
      return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
    } else {
      return null;
    }
  }

  override get activity(): IDDBActivityData | null {
    if (this.is2014) {
      return {
        data: {
          roll: activityRoll({ formula: "4d10 + (2*@item.level)d10", name: "HP Effected", visible: false }),
        },
      };
    } else {
      return null;
    }
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        noCreate: true,
        options: { expiry: "sourceEnd" },
      },
    ];
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag | null {
    if (this.is2014) {
      return {
        name: "colorSpray.js",
        type: "spell",
        triggerPoints: ["preActiveEffects"],
      };
    }
    return null;
  }

  override get itemMacro(): IDDBItemMacro | null {
    if (this.is2014) {
      return {
        name: "colorSpray.js",
        type: "spell",
      };
    }
    return null;
  }

}
