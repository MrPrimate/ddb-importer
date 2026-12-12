import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch } from "../../data/ActivityShapes";

export default class SpiritQuery extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Augury",
      addItemConsume: true,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }

}
