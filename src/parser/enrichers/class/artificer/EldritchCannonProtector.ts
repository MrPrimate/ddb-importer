import DDBEnricherData from "../../data/DDBEnricherData";
import { usesPatch } from "../../data/ActivityShapes";

export default class EldritchCannonProtector extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: this.is2014 ? 1 : null,
          denomination: this.is2014 ? 8 : null,
          bonus: this.is2014 ? "@abilities.int.mod" : null as unknown as string, // null clears the bonus; param type is narrower
          customFormula: this.is2014 ? null : `@scale.${this.subclassIdentifier("Artillerist")}.healing-dice + @abilities.int.mod`,
          types: ["temphp"],
        }),
        target: {
          affects: {
            type: "creature",
          },
          template: {
            contiguous: false,
            type: "radius",
            size: "10",
            units: "ft",
          },
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({ spent: null, max: "" }),
    };
  }
}
