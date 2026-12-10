import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class MantleOfInspiration extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        description: {
          chatFlavor: "Each creature can immediately use its reaction to move up to its speed, without provoking opportunity attacks.",
        },
        range: rangePatch({ units: "self" }),
        target: {
          template: {
            count: "",
            contiguous: false,
            type: "radius",
            size: "60",
            width: "",
            height: "",
            units: "ft",
          },
          affects: {
            count: "@abilities.cha.mod",
            type: "ally",
            choice: true,
            special: "",
          },
          prompt: false,
        },
        healing: DDBEnricherData.basicDamagePart({
          customFormula: this.is2014 ? `@scale.${this.subclassIdentifier("College of Glamour")}.mantle-of-inspiration` : `2 * @scale.${this.subclassIdentifier("College of Glamour")}.mantle-of-inspiration`,
          types: ["temphp"],
        }),
      },
    };
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "feat",
      name: "mantleOfInspiration.js",
      triggerPoints: ["preTargeting"],
    };
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "feat",
      name: "mantleOfInspiration.js",
    };
  }

}
