import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch } from "../../data/ActivityShapes";

export default class AscendantStep extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Levitate",
      addItemConsume: false,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }
}
