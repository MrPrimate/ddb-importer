import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class SummonManifestation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "action",
      data: {
        save: {
          ability: ["cha"],
          dc: {
            calculation: "spellcasting",
            formula: "",
          },
        },
        range: rangePatch({ units: "ft", value: "120" }),
        target: {
          template: {
            type: "radius",
            size: "30",
            units: "ft",
            count: "",
            contiguous: false,
            width: "",
            height: "",
          },
        },
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "necrotic" }),
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, type: "radiant" }),
          ],
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blinded",
        options: {
          expiry: "targetEnd",
          description: "Blinded until the end of its next turn (failed save only).",
        },
        statuses: ["Blinded"],
      },
    ];
  }

}
